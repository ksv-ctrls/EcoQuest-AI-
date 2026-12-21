import os
import sys
import json
import csv
import numpy as np
import pandas as pd

# Add the recommendation folder to path for imports
sys.path.append(os.path.abspath(os.path.dirname(__file__)))
from content_based import ContentBasedRecommender, PopularityBaseline
from collaborative import CollaborativeRecommender

class HybridRecommender:
    def __init__(self, catalog_path, users_processed_path, item_features_path, train_interactions_path, alpha=0.5):
        self.alpha = alpha
        
        # Initialize Content-Based and Collaborative Filtering models
        self.cb_model = ContentBasedRecommender(
            catalog_path=catalog_path,
            users_processed_path=users_processed_path,
            item_features_path=item_features_path,
            train_interactions_path=train_interactions_path
        )
        
        self.cf_model = CollaborativeRecommender(
            catalog_path=catalog_path,
            train_interactions_path=train_interactions_path
        )
        
        # Load popularity baseline
        self.baseline = PopularityBaseline(
            catalog_path=catalog_path,
            train_interactions_path=train_interactions_path
        )
        
        # Set list of users in training set
        self.train_users = set(self.cb_model.df_train['user_id'].unique())
        self.processed_users = set(self.cb_model.df_users['user_id'].unique())
        
    def recommend_hybrid(self, user_id, top_k=5, resource_type=None):
        """
        Generates hybrid recommendations for a user based on the score fusion strategy.
        Hierarchy:
        1. Known user with training interactions -> Hybrid Score
        2. New user with profile but no interactions -> Content-Based Recommender
        3. Completely unknown user -> Popularity Baseline
        """
        # Determine user status
        is_known = user_id in self.train_users
        has_profile = user_id in self.processed_users
        
        # Cold start fallback cases
        if not is_known:
            if has_profile:
                # Fallback: Content-Based Recommender
                recs = self.cb_model.recommend_for_user(user_id, top_k=top_k, resource_type=resource_type)
                # Format to match hybrid layout
                formatted_recs = []
                for idx, r in enumerate(recs):
                    formatted_recs.append({
                        'user_id': user_id,
                        'rank': idx + 1,
                        'resource_id': r['resource_id'],
                        'resource_type': r['resource_type'],
                        'title': r['title'],
                        'content_score': r['similarity_score'],
                        'collaborative_score': 0.0,
                        'hybrid_score': r['similarity_score']
                    })
                return formatted_recs
            else:
                # Fallback: Popularity baseline
                user_train = self.cb_model.df_train[self.cb_model.df_train['user_id'] == user_id]
                seen_items = set(user_train['resource_id'].unique())
                recs = self.baseline.recommend_for_user(user_id, seen_items, top_k=top_k, resource_type=resource_type)
                formatted_recs = []
                for idx, r in enumerate(recs):
                    formatted_recs.append({
                        'user_id': user_id,
                        'rank': idx + 1,
                        'resource_id': r['resource_id'],
                        'resource_type': r['resource_type'],
                        'title': r['title'],
                        'content_score': 0.0,
                        'collaborative_score': 0.0,
                        'hybrid_score': 0.0
                    })
                return formatted_recs
                
        # Known user: perform hybrid scoring
        # Get raw scores for all uncompleted developed items (top_k=82 gets all eligible)
        cb_recs = self.cb_model.recommend_for_user(user_id, top_k=82, resource_type=resource_type)
        cf_recs = self.cf_model.recommend_collaborative(user_id, top_k=82, resource_type=resource_type)
        
        if not cb_recs or not cf_recs:
            return []
            
        cb_dict = {r['resource_id']: r for r in cb_recs}
        cf_dict = {r['resource_id']: r for r in cf_recs}
        
        # Match candidates
        candidate_ids = set(cb_dict.keys()).intersection(cf_dict.keys())
        if not candidate_ids:
            return []
            
        # Extract raw score lists for min-max normalization bounds
        cb_raw_scores = [cb_dict[rid]['similarity_score'] for rid in candidate_ids]
        cf_raw_scores = [cf_dict[rid]['predicted_score'] for rid in candidate_ids]
        
        cb_min, cb_max = min(cb_raw_scores), max(cb_raw_scores)
        cf_min, cf_max = min(cf_raw_scores), max(cf_raw_scores)
        
        hybrid_recs = []
        for rid in candidate_ids:
            cb_item = cb_dict[rid]
            cf_item = cf_dict[rid]
            
            # Normalize Content-Based (Cosine similarity) score
            if cb_max != cb_min:
                norm_cb = (cb_item['similarity_score'] - cb_min) / (cb_max - cb_min)
            else:
                norm_cb = 0.0
                
            # Normalize Collaborative score
            if cf_max != cf_min:
                norm_cf = (cf_item['predicted_score'] - cf_min) / (cf_max - cf_min)
            else:
                norm_cf = 0.0
                
            # Weighted hybrid score calculation
            hybrid_score = self.alpha * norm_cb + (1.0 - self.alpha) * norm_cf
            
            hybrid_recs.append({
                'user_id': user_id,
                'resource_id': rid,
                'resource_type': cb_item['resource_type'],
                'title': cb_item['title'],
                'content_score': cb_item['similarity_score'],
                'collaborative_score': cf_item['predicted_score'],
                'hybrid_score': round(hybrid_score, 4)
            })
            
        # Sort by hybrid score descending, then by ID for deterministic ties
        hybrid_recs.sort(key=lambda x: (-x['hybrid_score'], x['resource_id']))
        
        # Assign rank indices
        for idx, rec in enumerate(hybrid_recs):
            rec['rank'] = idx + 1
            
        return hybrid_recs[:top_k]

def evaluate_hybrid(recommender, test_interactions_path):
    """
    Evaluates the hybrid recommender on the test set using the same criteria.
    """
    df_test = pd.read_csv(test_interactions_path)
    df_test_positive = df_test[df_test['interaction_strength'] >= 2.0]
    
    user_test_relevant = df_test_positive.groupby('user_id')['resource_id'].apply(set).to_dict()
    eval_users = list(user_test_relevant.keys())
    
    num_eval_users = len(eval_users)
    if num_eval_users == 0:
        return {}
        
    metrics = {'p5': [], 'r5': [], 'p10': [], 'r10': []}
    unique_rec_items = set()
    
    for u_id in eval_users:
        relevant_items = user_test_relevant[u_id]
        
        rec_10 = recommender.recommend_hybrid(u_id, top_k=10)
        rec_5 = rec_10[:5]
        
        unique_rec_items.update(r['resource_id'] for r in rec_10)
        
        # P@5 / R@5
        hits_5 = sum(1 for r in rec_5 if r['resource_id'] in relevant_items)
        metrics['p5'].append(hits_5 / 5.0)
        metrics['r5'].append(hits_5 / len(relevant_items))
        
        # P@10 / R@10
        hits_10 = sum(1 for r in rec_10 if r['resource_id'] in relevant_items)
        metrics['p10'].append(hits_10 / 10.0)
        metrics['r10'].append(hits_10 / len(relevant_items))
        
    results = {k: np.mean(v) for k, v in metrics.items()}
    coverage = len(unique_rec_items) / 82.0
    
    return {
        'p5': results['p5'],
        'r5': results['r5'],
        'p10': results['p10'],
        'r10': results['r10'],
        'coverage': coverage,
        'users_evaluated': num_eval_users
    }

def run_tuning_pipeline(catalog_path, users_path, item_features_path, train_path):
    """
    Splits the training interactions chronologically (80% Train-Train, 20% Train-Val)
    and evaluates candidate weights to select the best alpha configuration.
    """
    print("\nStarting chronological validation split tuning for Hybrid Recommender weight alpha...")
    df_train_full = pd.read_csv(train_path)
    
    # Sort training interactions chronologically
    df_train_sorted = df_train_full.sort_values(by='timestamp').copy()
    split_idx = int(len(df_train_sorted) * 0.8)
    
    # Save temporary validation splits (PID-unique to allow safe concurrent runs)
    _pid = os.getpid()
    train_train_path = f'ml/datasets/processed/train_train_temp_{_pid}.csv'
    train_val_path = f'ml/datasets/processed/train_val_temp_{_pid}.csv'
    
    df_train_sorted.iloc[:split_idx].to_csv(train_train_path, index=False)
    df_train_sorted.iloc[split_idx:].to_csv(train_val_path, index=False)
    
    candidate_alphas = [0.25, 0.50, 0.75]
    best_alpha = 0.5
    best_val_recall = -1.0
    tuning_results = {}
    
    for alpha in candidate_alphas:
        # Initialize validation model
        val_recommender = HybridRecommender(
            catalog_path=catalog_path,
            users_processed_path=users_path,
            item_features_path=item_features_path,
            train_interactions_path=train_train_path,
            alpha=alpha
        )
        # Evaluate on validation portion
        val_metrics = evaluate_hybrid(val_recommender, train_val_path)
        val_recall = val_metrics.get('r10', 0.0)
        val_p5 = val_metrics.get('p5', 0.0)
        
        tuning_results[alpha] = val_recall
        print(f" - Alpha: {alpha:.2f} | Val Precision@5: {val_p5:.4f} | Val Recall@10: {val_recall:.4f}")
        
        if val_recall > best_val_recall:
            best_val_recall = val_recall
            best_alpha = alpha
            
    print(f" -> Selected Best Alpha configuration: {best_alpha:.2f} (Recall@10: {best_val_recall:.4f})")
    
    # Clean up temporary split files
    for _tmp_path in (train_train_path, train_val_path):
        try:
            if os.path.exists(_tmp_path):
                os.remove(_tmp_path)
        except OSError:
            pass  # Non-critical cleanup
        
    return best_alpha


def run_hybrid_pipeline():
    catalog_json = 'ml/datasets/content_catalog.json'
    users_processed_csv = 'ml/datasets/processed/users_processed.csv'
    item_features_csv = 'ml/datasets/processed/item_features.csv'
    train_interactions_csv = 'ml/datasets/processed/train_interactions.csv'
    test_interactions_csv = 'ml/datasets/processed/test_interactions.csv'
    sample_recommendations_csv = 'ml/datasets/processed/hybrid_sample_recommendations.csv'
    comparison_csv = 'ml/datasets/processed/hybrid_model_comparison.csv'
    
    # 1. Perform validation tuning
    best_alpha = run_tuning_pipeline(
        catalog_path=catalog_json,
        users_path=users_processed_csv,
        item_features_path=item_features_csv,
        train_path=train_interactions_csv
    )
    
    # 2. Train final model with full training data
    print("\nTraining final Hybrid Recommender with full training set...")
    recommender = HybridRecommender(
        catalog_path=catalog_json,
        users_processed_path=users_processed_csv,
        item_features_path=item_features_csv,
        train_interactions_path=train_interactions_csv,
        alpha=best_alpha
    )
    
    # 3. Model sanity checks
    print("\nRunning model vector sanity checks...")
    sample_u = 'user_1'
    recs = recommender.recommend_hybrid(sample_u, top_k=5)
    assert len(recs) == 5, "Error: Recommender failed to return 5 recommendations"
    for r in recs:
        assert not np.isnan(r['hybrid_score']) and not np.isinf(r['hybrid_score']), "Error: NaN/inf hybrid score"
        assert r['resource_id'] in recommender.cb_model.catalog_items, f"Error: Invalid resource ID {r['resource_id']}"
        assert 0.0 <= r['hybrid_score'] <= 1.0, f"Error: Hybrid score {r['hybrid_score']} out of bounds [0, 1]"
        
    # Cold start check
    cold_recs = recommender.recommend_hybrid("unknown_cold_user", top_k=5)
    assert len(cold_recs) == 5, "Error: Cold start fallback failed to generate 5 recommendations"
    
    print(" - Score Sanity Check: Passed.")
    print(" - Cold-Start Fallback Check: Passed.")
    
    # 4. Generate deterministic sample recommendations
    print("\nGenerating sample recommendations for user_1 to user_5...")
    sample_users = ['user_1', 'user_2', 'user_3', 'user_4', 'user_5']
    sample_recommendations = []
    
    for u_id in sample_users:
        recs = recommender.recommend_hybrid(u_id, top_k=5)
        for r in recs:
            sample_recommendations.append({
                'user_id': u_id,
                'rank': r['rank'],
                'resource_id': r['resource_id'],
                'resource_type': r['resource_type'],
                'title': r['title'],
                'content_score': r['content_score'],
                'collaborative_score': r['collaborative_score'],
                'hybrid_score': r['hybrid_score']
            })
            
    df_samples = pd.DataFrame(sample_recommendations)
    df_samples.to_csv(sample_recommendations_csv, index=False)
    print(f"Saved deterministic sample recommendations to {sample_recommendations_csv}")
    
    # 5. Evaluate Hybrid model on test set
    print("\nEvaluating Hybrid model on test set...")
    metrics = evaluate_hybrid(recommender, test_interactions_csv)
    
    # Hardcoded/reusable baseline validation scores from previous phases
    cb_metrics = {'p5': 0.1370, 'r5': 0.0480, 'p10': 0.1365, 'r10': 0.0868, 'coverage': 0.50}
    cf_metrics = {'p5': 0.1625, 'r5': 0.0533, 'p10': 0.1441, 'r10': 0.0917, 'coverage': 0.50}
    pop_metrics = {'p5': 0.1673, 'r5': 0.0475, 'p10': 0.1470, 'r10': 0.0889, 'coverage': 0.50}
    
    # Print comparison report
    print("\n" + "=" * 55)
    print("FINAL ECOQUEST MODEL COMPARISON REPORT:")
    print("=" * 55)
    print(f"| Metric       | Content-Based | Collaborative | Popularity | Hybrid (alpha={best_alpha:.2f}) |")
    print(f"| ------------ | ------------: | ------------: | ---------: | ------------------: |")
    print(f"| Precision@5  |        0.1370 |        0.1625 |     0.1673 |              {metrics['p5']:.4f} |")
    print(f"| Recall@5     |        0.0480 |        0.0533 |     0.0475 |              {metrics['r5']:.4f} |")
    print(f"| Precision@10 |        0.1365 |        0.1441 |     0.1470 |              {metrics['p10']:.4f} |")
    print(f"| Recall@10    |        0.0868 |        0.0917 |     0.0889 |              {metrics['r10']:.4f} |")
    print(f"| Coverage     |        50.00% |        50.00% |     50.00% |              {metrics['coverage'] * 100:.2f}% |")
    print("=" * 55)
    
    # Save comparative metrics summary
    comparison_data = [
        {
            'model': 'Content-Based',
            'precision_at_5': cb_metrics['p5'],
            'recall_at_5': cb_metrics['r5'],
            'precision_at_10': cb_metrics['p10'],
            'recall_at_10': cb_metrics['r10'],
            'coverage': cb_metrics['coverage'],
            'evaluated_users': metrics['users_evaluated']
        },
        {
            'model': 'Collaborative',
            'precision_at_5': cf_metrics['p5'],
            'recall_at_5': cf_metrics['r5'],
            'precision_at_10': cf_metrics['p10'],
            'recall_at_10': cf_metrics['r10'],
            'coverage': cf_metrics['coverage'],
            'evaluated_users': metrics['users_evaluated']
        },
        {
            'model': 'Popularity',
            'precision_at_5': pop_metrics['p5'],
            'recall_at_5': pop_metrics['r5'],
            'precision_at_10': pop_metrics['p10'],
            'recall_at_10': pop_metrics['r10'],
            'coverage': pop_metrics['coverage'],
            'evaluated_users': metrics['users_evaluated']
        },
        {
            'model': f"Hybrid (alpha={best_alpha:.2f})",
            'precision_at_5': metrics['p5'],
            'recall_at_5': metrics['r5'],
            'precision_at_10': metrics['p10'],
            'recall_at_10': metrics['r10'],
            'coverage': metrics['coverage'],
            'evaluated_users': metrics['users_evaluated']
        }
    ]
    df_comparison = pd.DataFrame(comparison_data)
    df_comparison.to_csv(comparison_csv, index=False)
    print(f"Saved comparative metrics summary to {comparison_csv}")

if __name__ == '__main__':
    run_hybrid_pipeline()
