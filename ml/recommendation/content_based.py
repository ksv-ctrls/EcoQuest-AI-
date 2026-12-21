import os
import sys
import json
import csv
import numpy as np
import pandas as pd

# Global taxonomy indices
SDG_LIST = [f"sdg-{i}" for i in range(1, 18)]
TOPIC_LIST = ['climate', 'water', 'biodiversity', 'waste', 'energy', 'general']
CONTENT_TYPE_LIST = ['reading', 'quiz', 'action', 'game']

SDG_TO_IDX = {sdg: idx for idx, sdg in enumerate(SDG_LIST)}
TOPIC_TO_IDX = {topic: idx for idx, topic in enumerate(TOPIC_LIST)}
CONTENT_TO_IDX = {ctype: idx for idx, ctype in enumerate(CONTENT_TYPE_LIST)}

def cosine_similarity(v1, v2):
    """
    Computes cosine similarity between two vectors from scratch.
    """
    norm1 = np.linalg.norm(v1)
    norm2 = np.linalg.norm(v2)
    if norm1 == 0.0 or norm2 == 0.0:
        return 0.0
    return float(np.dot(v1, v2) / (norm1 * norm2))

class ContentBasedRecommender:
    def __init__(self, catalog_path, users_processed_path, item_features_path, train_interactions_path):
        # Load catalog
        with open(catalog_path, 'r', encoding='utf-8') as f:
            self.catalog = json.load(f)
            
        self.catalog_items = {}
        for item_type in ['lessons', 'quizzes', 'missions', 'games']:
            for item in self.catalog[item_type]:
                self.catalog_items[item['resource_id']] = item
                
        # Load user and item features
        self.df_users = pd.read_csv(users_processed_path)
        self.df_item_features = pd.read_csv(item_features_path)
        
        # Load train interactions for user history profiles
        if os.path.exists(train_interactions_path):
            self.df_train = pd.read_csv(train_interactions_path)
        else:
            self.df_train = pd.DataFrame(columns=['user_id', 'resource_id', 'interaction_strength'])
            
        # Build item vectors (82 x 28)
        self.item_vectors = self._build_item_vectors()
        
    def _build_item_vectors(self):
        """
        Builds 28-dimensional vectors for all 82 catalog items.
        Feature Space:
        - SDGs: 17 dims
        - Topics: 6 dims
        - Difficulty: 1 dim (0.0 = easy/beginner, 0.5 = medium/intermediate, 1.0 = hard/advanced)
        - Content Type: 4 dims
        """
        item_vectors = {}
        for idx, row in self.df_item_features.iterrows():
            r_id = row['resource_id']
            r_type = row['resource_type']
            sdg_id = row['sdg_id']
            
            # Find item details from catalog to extract topic and content_type
            cat_item = self.catalog_items.get(r_id)
            if not cat_item:
                continue
                
            topic = cat_item['topic']
            content_type = cat_item['content_type']
            difficulty = cat_item['difficulty'].lower().strip()
            
            # Map difficulty to scale [0, 1]
            diff_val = 0.0
            if difficulty in ['medium', 'intermediate']:
                diff_val = 0.5
            elif difficulty in ['hard', 'advanced']:
                diff_val = 1.0
                
            vector = np.zeros(28)
            
            # 1. SDG (0 to 16)
            if sdg_id in SDG_TO_IDX:
                vector[SDG_TO_IDX[sdg_id]] = 1.0
                
            # 2. Topic (17 to 22)
            if topic in TOPIC_TO_IDX:
                vector[17 + TOPIC_TO_IDX[topic]] = 1.0
                
            # 3. Difficulty (23)
            vector[23] = diff_val
            
            # 4. Content Type (24 to 27)
            if content_type in CONTENT_TO_IDX:
                vector[24 + CONTENT_TO_IDX[content_type]] = 1.0
                
            item_vectors[r_id] = vector
            
        return item_vectors
        
    def get_user_preference_vector(self, user_id):
        """
        Constructs a 28-dimensional preference profile vector for the user
        balancing onboarding choices and training interaction history.
        """
        user_rows = self.df_users[self.df_users['user_id'] == user_id]
        if len(user_rows) == 0:
            # Fallback vector for unknown user (default general preference)
            fallback = np.zeros(28)
            fallback[17 + TOPIC_TO_IDX['general']] = 1.0  # general topic
            fallback[24 + CONTENT_TO_IDX['reading']] = 1.0 # reading type
            return fallback
            
        user_row = user_rows.iloc[0]
        v_user = np.zeros(28)
        
        # 1. Onboarding Explicit Preferences
        # SDGs (0-16)
        for idx, sdg in enumerate(SDG_LIST):
            v_user[idx] = float(user_row.get(f'fav_sdg_{sdg}', 0.0)) * 2.0
            
        # Topics (17-22)
        for idx, topic in enumerate(TOPIC_LIST):
            if topic != 'general':
                v_user[17 + idx] = float(user_row.get(f'skill_{topic}', 0.5)) * 2.0
            else:
                v_user[17 + idx] = 0.0
                
        # Content Types (24-27)
        v_user[24] = float(user_row.get('style_reading', 0.0)) * 1.5     # reading
        v_user[25] = float(user_row.get('style_analytic', 0.0)) * 1.5    # quiz
        v_user[26] = float(user_row.get('style_kinesthetic', 0.0)) * 1.5 # action
        v_user[27] = float(user_row.get('style_interactive', 0.0)) * 1.5 # game
        
        # Base difficulty preference (23) from level / education
        difficulty_accumulator = float(user_row.get('level', 0.5)) * 1.0
        difficulty_weight = 1.0
        
        # 2. Enrich with training interaction logs (implicit feedback)
        user_history = self.df_train[self.df_train['user_id'] == user_id]
        if len(user_history) > 0:
            # Group by item to count maximum strength (repetition cap handled at pipeline level)
            item_strengths = user_history.groupby('resource_id')['interaction_strength'].max().to_dict()
            
            for r_id, strength in item_strengths.items():
                cat_item = self.catalog_items.get(r_id)
                if not cat_item:
                    continue
                    
                sdg_id = cat_item['sdg_id']
                topic = cat_item['topic']
                content_type = cat_item['content_type']
                difficulty = cat_item['difficulty'].lower().strip()
                
                diff_val = 0.0
                if difficulty in ['medium', 'intermediate']:
                    diff_val = 0.5
                elif difficulty in ['hard', 'advanced']:
                    diff_val = 1.0
                    
                # Increment preferences
                if sdg_id in SDG_TO_IDX:
                    v_user[SDG_TO_IDX[sdg_id]] += strength * 0.5
                if topic in TOPIC_TO_IDX:
                    v_user[17 + TOPIC_TO_IDX[topic]] += strength * 0.5
                if content_type in CONTENT_TO_IDX:
                    v_user[24 + CONTENT_TO_IDX[content_type]] += strength * 0.5
                    
                # Accumulate difficulty weighted by strength
                difficulty_accumulator += diff_val * strength
                difficulty_weight += strength
                
        # Final weighted average difficulty preference
        v_user[23] = difficulty_accumulator / difficulty_weight
        
        return v_user
        
    def recommend_for_user(self, user_id, top_k=5, resource_type=None):
        """
        Generates top-K content recommendations for a user.
        Filters out resources already completed in the training history.
        """
        v_user = self.get_user_preference_vector(user_id)
        
        # Identify already interacted items in training set
        user_history = self.df_train[self.df_train['user_id'] == user_id]
        seen_items = set(user_history['resource_id'].unique())
        
        recommendations = []
        for r_id, v_item in self.item_vectors.items():
            # Filter 1: Exclude already seen/completed items in training set
            if r_id in seen_items:
                continue
                
            cat_item = self.catalog_items.get(r_id)
            if not cat_item:
                continue
                
            # Filter 2: Filter by resource type if specified
            if resource_type and cat_item['resource_type'] != resource_type:
                continue
                
            # Filter 3: Skip placeholders to ensure we recommend real resources
            if cat_item.get('is_placeholder', False):
                continue
                
            score = cosine_similarity(v_user, v_item)
            
            recommendations.append({
                'user_id': user_id,
                'resource_id': r_id,
                'resource_type': cat_item['resource_type'],
                'title': cat_item['title'],
                'similarity_score': round(score, 4)
            })
            
        # Sort by similarity score descending, and alphabetically by ID for deterministic ties
        recommendations.sort(key=lambda x: (-x['similarity_score'], x['resource_id']))
        
        # Assign rank index
        for rank_idx, rec in enumerate(recommendations):
            rec['rank'] = rank_idx + 1
            
        return recommendations[:top_k]

class PopularityBaseline:
    """
    Simple popularity baseline for offline metrics comparison.
    Recommends the most popular uncompleted items from the training set.
    """
    def __init__(self, catalog_path, train_interactions_path):
        with open(catalog_path, 'r', encoding='utf-8') as f:
            catalog = json.load(f)
            
        self.catalog_items = {}
        for item_type in ['lessons', 'quizzes', 'missions', 'games']:
            for item in catalog[item_type]:
                self.catalog_items[item['resource_id']] = item
                
        df_train = pd.read_csv(train_interactions_path)
        # Count unique users who interacted with each item
        self.popularity = df_train.groupby('resource_id')['user_id'].nunique().to_dict()
        
        # Sort items by popularity count
        self.sorted_popular = sorted(
            [rid for rid in self.catalog_items.keys() if not self.catalog_items[rid].get('is_placeholder', False)],
            key=lambda x: (-self.popularity.get(x, 0), x)
        )
        
    def recommend_for_user(self, user_id, seen_items, top_k=5, resource_type=None):
        recommendations = []
        for r_id in self.sorted_popular:
            if r_id in seen_items:
                continue
                
            cat_item = self.catalog_items.get(r_id)
            if not cat_item:
                continue
            if resource_type and cat_item['resource_type'] != resource_type:
                continue
                
            recommendations.append({
                'user_id': user_id,
                'resource_id': r_id,
                'resource_type': cat_item['resource_type'],
                'title': cat_item['title'],
                'similarity_score': float(self.popularity.get(r_id, 0)) # Popularity score
            })
            if len(recommendations) == top_k:
                break
                
        for rank_idx, rec in enumerate(recommendations):
            rec['rank'] = rank_idx + 1
            
        return recommendations

def evaluate_models(recommender, baseline, test_interactions_path):
    """
    Evaluates the content-based recommender and popularity baseline using the held-out test split.
    Threshold for relevant interaction is set to interaction_strength >= 2.0 (representing active completion).
    """
    df_test = pd.read_csv(test_interactions_path)
    
    # Filter test set for positive feedback interactions
    df_test_positive = df_test[df_test['interaction_strength'] >= 2.0]
    
    # Group relevant items by user
    user_test_relevant = df_test_positive.groupby('user_id')['resource_id'].apply(set).to_dict()
    
    eval_users = list(user_test_relevant.keys())
    num_eval_users = len(eval_users)
    
    if num_eval_users == 0:
        print("Warning: No users found with positive test interactions for evaluation.")
        return
        
    # Metrics accumulator
    cb_metrics = {'p5': [], 'r5': [], 'p10': [], 'r10': []}
    pop_metrics = {'p5': [], 'r5': [], 'p10': [], 'r10': []}
    
    cb_unique_rec_items = set()
    pop_unique_rec_items = set()
    
    for u_id in eval_users:
        relevant_items = user_test_relevant[u_id]
        
        # User training seen items
        user_train = recommender.df_train[recommender.df_train['user_id'] == u_id]
        seen_items = set(user_train['resource_id'].unique())
        
        # 1. Content-based recommendations
        rec_cb_5 = recommender.recommend_for_user(u_id, top_k=5)
        rec_cb_10 = recommender.recommend_for_user(u_id, top_k=10)
        
        cb_unique_rec_items.update(r['resource_id'] for r in rec_cb_10)
        
        # P@5 / R@5
        hits_5 = sum(1 for r in rec_cb_5 if r['resource_id'] in relevant_items)
        cb_metrics['p5'].append(hits_5 / 5.0)
        cb_metrics['r5'].append(hits_5 / len(relevant_items))
        
        # P@10 / R@10
        hits_10 = sum(1 for r in rec_cb_10 if r['resource_id'] in relevant_items)
        cb_metrics['p10'].append(hits_10 / 10.0)
        cb_metrics['r10'].append(hits_10 / len(relevant_items))
        
        # 2. Popularity baseline recommendations
        rec_pop_5 = baseline.recommend_for_user(u_id, seen_items, top_k=5)
        rec_pop_10 = baseline.recommend_for_user(u_id, seen_items, top_k=10)
        
        pop_unique_rec_items.update(r['resource_id'] for r in rec_pop_10)
        
        # Pop P@5 / R@5
        pop_hits_5 = sum(1 for r in rec_pop_5 if r['resource_id'] in relevant_items)
        pop_metrics['p5'].append(pop_hits_5 / 5.0)
        pop_metrics['r5'].append(pop_hits_5 / len(relevant_items))
        
        # Pop P@10 / R@10
        pop_hits_10 = sum(1 for r in rec_pop_10 if r['resource_id'] in relevant_items)
        pop_metrics['p10'].append(pop_hits_10 / 10.0)
        pop_metrics['r10'].append(pop_hits_10 / len(relevant_items))
        
    # Calculate averages
    cb_results = {k: np.mean(v) for k, v in cb_metrics.items()}
    pop_results = {k: np.mean(v) for k, v in pop_metrics.items()}
    
    # Coverage calculation (over all 82 catalog items)
    cb_coverage = len(cb_unique_rec_items) / 82.0
    pop_coverage = len(pop_unique_rec_items) / 82.0
    
    print("\n" + "=" * 45)
    print("OFFLINE MODEL EVALUATION REPORT:")
    print("=" * 45)
    print(f"Evaluated Users Count:          {num_eval_users}")
    print(f"Total Unique Catalog Items:     82")
    print("\nContent-Based Filtering (ML):")
    print(f" - Precision@5:                 {cb_results['p5']:.4f}")
    print(f" - Recall@5:                    {cb_results['r5']:.4f}")
    print(f" - Precision@10:                {cb_results['p10']:.4f}")
    print(f" - Recall@10:                   {cb_results['r10']:.4f}")
    print(f" - Item Coverage:               {cb_coverage * 100:.2f}% ({len(cb_unique_rec_items)}/82)")
    
    print("\nPopularity Baseline:")
    print(f" - Precision@5:                 {pop_results['p5']:.4f}")
    print(f" - Recall@5:                    {pop_results['r5']:.4f}")
    print(f" - Precision@10:                {pop_results['p10']:.4f}")
    print(f" - Recall@10:                   {pop_results['r10']:.4f}")
    print(f" - Item Coverage:               {pop_coverage * 100:.2f}% ({len(pop_unique_rec_items)}/82)")
    print("=" * 45)
    
    return {
        'cb': cb_results,
        'cb_cov': cb_coverage,
        'pop': pop_results,
        'pop_cov': pop_coverage,
        'users_evaluated': num_eval_users
    }

def run_pipeline():
    # File paths
    catalog_json = 'ml/datasets/content_catalog.json'
    users_processed_csv = 'ml/datasets/processed/users_processed.csv'
    item_features_csv = 'ml/datasets/processed/item_features.csv'
    train_interactions_csv = 'ml/datasets/processed/train_interactions.csv'
    test_interactions_csv = 'ml/datasets/processed/test_interactions.csv'
    sample_recommendations_csv = 'ml/datasets/processed/content_based_sample_recommendations.csv'
    
    # Initialize models
    print("Initializing Content-Based Recommender...")
    recommender = ContentBasedRecommender(
        catalog_path=catalog_json,
        users_processed_path=users_processed_csv,
        item_features_path=item_features_csv,
        train_interactions_path=train_interactions_csv
    )
    
    print("Initializing Popularity Baseline...")
    baseline = PopularityBaseline(
        catalog_path=catalog_json,
        train_interactions_path=train_interactions_csv
    )
    
    # Run validation tests
    print("\nRunning model vector sanity validations...")
    assert len(recommender.item_vectors) == 82, f"Error: Item vectors count {len(recommender.item_vectors)} != 82"
    
    # Verify no NaN or Inf in similarity calculations
    sample_u = recommender.df_users.iloc[0]['user_id']
    sample_recs = recommender.recommend_for_user(sample_u, top_k=82)
    for r in sample_recs:
        score = r['similarity_score']
        assert not np.isnan(score) and not np.isinf(score), f"Error: NaN/inf similarity score for {r['resource_id']}"
        assert -1.0 <= score <= 1.0, f"Error: Similarity score {score} out of bounds [-1, 1]"
        assert r['resource_id'] in recommender.catalog_items, f"Error: Recommended invalid resource ID {r['resource_id']}"
        
    print(" - Vector Sanity: Passed.")
    print(" - Similarity Score Limits Check: Passed.")
    
    # Generate and save recommendations for at least 5 sample users
    print("\nGenerating sample recommendations for users: user_1 to user_5...")
    sample_users = ['user_1', 'user_2', 'user_3', 'user_4', 'user_5']
    sample_recommendations = []
    
    for u_id in sample_users:
        recs = recommender.recommend_for_user(u_id, top_k=5)
        for r in recs:
            sample_recommendations.append({
                'user_id': u_id,
                'rank': r['rank'],
                'resource_id': r['resource_id'],
                'resource_type': r['resource_type'],
                'title': r['title'],
                'similarity_score': r['similarity_score']
            })
            
    df_samples = pd.DataFrame(sample_recommendations)
    df_samples.to_csv(sample_recommendations_csv, index=False)
    print(f"Saved deterministic sample recommendations to {sample_recommendations_csv}")
    
    # Offline evaluation
    results = evaluate_models(recommender, baseline, test_interactions_csv)
    return results

if __name__ == '__main__':
    run_pipeline()
