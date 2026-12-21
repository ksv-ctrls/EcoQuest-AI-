import os
import sys
import json
import csv
import pandas as pd
import numpy as np

# Import custom feature engineering modules
from feature_engineering import (
    CustomMinMaxScaler,
    encode_ordinal_education,
    encode_ordinal_difficulty,
    generate_one_hot,
    generate_multi_hot,
    calculate_interaction_strength
)

def run_preprocessing(users_path, interactions_path, catalog_path, output_dir):
    print("=== STARTING ML PREPROCESSING & FEATURE ENGINEERING ===")
    
    os.makedirs(output_dir, exist_ok=True)
    
    # 1. Load raw data
    print("Loading raw datasets...")
    if not os.path.exists(catalog_path):
        print(f"Error: Content catalog not found at {catalog_path}")
        sys.exit(1)
        
    with open(catalog_path, 'r', encoding='utf-8') as f:
        catalog = json.load(f)
        
    df_users_raw = pd.read_csv(users_path)
    df_interactions_raw = pd.read_csv(interactions_path)
    
    raw_user_count = len(df_users_raw)
    raw_interaction_count = len(df_interactions_raw)
    print(f" - Raw users: {raw_user_count}")
    print(f" - Raw interactions: {raw_interaction_count}")
    
    # --- ITEM FEATURE ENGINEERING ---
    print("\nProcessing item feature matrix...")
    
    # Extract items from catalog lists
    all_items = []
    for item_type in ['lessons', 'quizzes', 'missions', 'games']:
        for item in catalog[item_type]:
            # Assign default duration minutes if missing or null
            duration = item.get('duration_minutes')
            if duration is None:
                if item_type == 'quizzes':
                    duration = 15
                elif item_type == 'missions':
                    duration = 180
                elif item_type == 'games':
                    duration = 10
                else:
                    duration = 15
            else:
                duration = float(duration)
                
            all_items.append({
                'resource_id': item['resource_id'],
                'resource_type': item['resource_type'],
                'sdg_id': item['sdg_id'],
                'topic': item['topic'],
                'difficulty': item['difficulty'],
                'content_type': item['content_type'],
                'duration_minutes': duration
            })
            
    df_items = pd.DataFrame(all_items)
    
    # Categorical ordinal encoding for difficulty
    df_items['difficulty_encoded'] = encode_ordinal_difficulty(df_items['difficulty'])
    
    # One-hot encoding for nominal item attributes
    df_res_type_oh = pd.get_dummies(df_items['resource_type'], prefix='res_type', dtype=float)
    df_sdg_oh = pd.get_dummies(df_items['sdg_id'], prefix='item_sdg', dtype=float)
    df_topic_oh = pd.get_dummies(df_items['topic'], prefix='item_topic', dtype=float)
    df_content_oh = pd.get_dummies(df_items['content_type'], prefix='item_content', dtype=float)
    
    # Min-max scaling for numeric features
    scaler_items = CustomMinMaxScaler()
    df_items = scaler_items.fit_transform(df_items, ['duration_minutes', 'difficulty_encoded'])
    
    # Combine item metadata and one-hot matrices
    df_item_features = pd.concat([
        df_items[['resource_id', 'resource_type', 'sdg_id', 'difficulty_encoded', 'duration_minutes']],
        df_res_type_oh,
        df_sdg_oh,
        df_topic_oh,
        df_content_oh
    ], axis=1)
    
    item_features_path = os.path.join(output_dir, 'item_features.csv')
    df_item_features.to_csv(item_features_path, index=False)
    print(f" - Item features generated. Shape: {df_item_features.shape}. Saved to {item_features_path}")
    
    # --- USER FEATURE ENGINEERING ---
    print("\nProcessing user features...")
    
    # Build aggregations from interactions
    # 1. Lessons completed
    df_lessons_comp = df_interactions_raw[
        (df_interactions_raw['interaction_type'] == 'lesson') & (df_interactions_raw['completed'] == True)
    ].groupby('user_id').size().rename('total_lessons_completed')
    
    # 2. Quizzes attempted & avg accuracy
    df_quizzes_att = df_interactions_raw[
        df_interactions_raw['interaction_type'] == 'quiz'
    ].groupby('user_id')
    
    total_quizzes_attempted = df_quizzes_att.size().rename('total_quizzes_attempted')
    avg_quiz_accuracy = df_quizzes_att['accuracy'].mean().rename('avg_quiz_accuracy')
    
    # 3. Missions completed
    df_missions_comp = df_interactions_raw[
        (df_interactions_raw['interaction_type'] == 'mission') & (df_interactions_raw['status'] == 'completed')
    ].groupby('user_id').size().rename('total_missions_completed')
    
    # 4. Games played
    df_games_played = df_interactions_raw[
        df_interactions_raw['interaction_type'] == 'game'
    ].groupby('user_id').size().rename('total_games_played')
    
    # 5. Active days (unique timestamps days)
    dt_index = pd.DatetimeIndex(pd.to_datetime(df_interactions_raw['timestamp']))
    df_interactions_raw['date'] = dt_index.date
    df_active_days = df_interactions_raw.groupby('user_id')['date'].nunique().rename('active_days')
    
    # Merge aggregations with user profiles
    df_users = df_users_raw.copy()
    df_users = df_users.merge(df_lessons_comp, on='user_id', how='left')
    df_users = df_users.merge(total_quizzes_attempted, on='user_id', how='left')
    df_users = df_users.merge(avg_quiz_accuracy, on='user_id', how='left')
    df_users = df_users.merge(df_missions_comp, on='user_id', how='left')
    df_users = df_users.merge(df_games_played, on='user_id', how='left')
    df_users = df_users.merge(df_active_days, on='user_id', how='left')
    
    # Fill NaN for users who had no interactions of a specific type
    df_users['total_lessons_completed'] = df_users['total_lessons_completed'].fillna(0.0)
    df_users['total_quizzes_attempted'] = df_users['total_quizzes_attempted'].fillna(0.0)
    df_users['avg_quiz_accuracy'] = df_users['avg_quiz_accuracy'].fillna(0.0)
    df_users['total_missions_completed'] = df_users['total_missions_completed'].fillna(0.0)
    df_users['total_games_played'] = df_users['total_games_played'].fillna(0.0)
    df_users['active_days'] = df_users['active_days'].fillna(0.0)
    
    # 6. Overall activity completion rate & custom engagement score
    total_actions = (df_users['total_lessons_completed'] + df_users['total_quizzes_attempted'] + 
                     df_users['total_missions_completed'] + df_users['total_games_played'])
                     
    # Ratio of completed to total interaction attempts
    completed_actions = (df_users['total_lessons_completed'] + 
                         df_interactions_raw[df_interactions_raw['completed'] == True].groupby('user_id').size().fillna(0.0) +
                         df_users['total_missions_completed'] + 
                         df_users['total_games_played'])
    
    df_users['completion_rate'] = (completed_actions / total_actions).fillna(0.0)
    
    # Custom engagement score weights: lessons=1.0, quizzes=1.5, games=2.0, missions=3.5
    df_users['engagement_score'] = (
        df_users['total_lessons_completed'] * 1.0 + 
        df_users['total_quizzes_attempted'] * 1.5 + 
        df_users['total_games_played'] * 2.0 + 
        df_users['total_missions_completed'] * 3.5
    )
    
    # Categorical Ordinal encoding
    df_users['education_encoded'] = encode_ordinal_education(df_users['education'])
    
    # Categorical One-hot encoding
    df_style_oh = generate_one_hot(df_users, 'learning_style', prefix='style')
    df_personality_oh = generate_one_hot(df_users, 'personality_type', prefix='personality')
    
    # Categorical Multi-hot encoding for favorite SDGs
    all_sdgs = [f"sdg-{x}" for x in range(1, 18)]
    df_sdgs_mh = generate_multi_hot(df_users['favorite_sdgs'], all_sdgs, prefix='fav_sdg')
    
    # Categorical Multi-hot encoding for habits
    all_habits = [
        "shorter-showers", "recycle-sorting", "byo-bag", "meat-free-meals",
        "unplug-standby", "led-bulbs", "plant-native", "public-transit",
        "plastic-free-bottle", "water-harvesting"
    ]
    df_habits_mh = generate_multi_hot(df_users['sustainability_habits'], all_habits, prefix='habit')
    
    # Numeric features normalization
    numeric_features = [
        'age', 'level', 'xp', 'eco_coins', 
        'skill_climate', 'skill_water', 'skill_biodiversity', 'skill_waste', 'skill_energy',
        'time_spent_learning_minutes', 'streak_days',
        'total_lessons_completed', 'total_quizzes_attempted', 'avg_quiz_accuracy',
        'total_missions_completed', 'total_games_played', 'completion_rate', 'active_days',
        'engagement_score', 'education_encoded'
    ]
    
    scaler_users = CustomMinMaxScaler()
    df_users = scaler_users.fit_transform(df_users, numeric_features)
    
    # Build complete model-ready feature matrix (Excluding persona!)
    df_users_processed = pd.concat([
        df_users[['user_id'] + numeric_features],
        df_style_oh,
        df_personality_oh,
        df_sdgs_mh,
        df_habits_mh
    ], axis=1)
    
    # Build debug/analysis dataset (Retaining persona and raw columns)
    df_users_debug = df_users.copy()
    
    processed_users_path = os.path.join(output_dir, 'users_processed.csv')
    debug_users_path = os.path.join(output_dir, 'users_debug.csv')
    
    df_users_processed.to_csv(processed_users_path, index=False)
    df_users_debug.to_csv(debug_users_path, index=False)
    
    print(f" - Processed users matrix generated. Shape: {df_users_processed.shape}. Saved to {processed_users_path}")
    print(f" - Debug users matrix generated. Shape: {df_users_debug.shape}. Saved to {debug_users_path}")
    
    # --- PROCESS INTERACTIONS & FEEDBACK ---
    print("\nProcessing interaction logs & calculating implicit feedback strength...")
    
    df_interactions = df_interactions_raw.copy()
    
    # Calculate derived interaction strength
    df_interactions['interaction_strength'] = df_interactions.apply(calculate_interaction_strength, axis=1)
    
    # Retain specified contract columns
    contract_cols = [
        'user_id', 'resource_id', 'resource_type', 'timestamp', 'interaction_type', 
        'completed', 'score', 'time_taken_seconds', 'sdg_id', 'difficulty', 'interaction_strength'
    ]
    df_processed_interactions = df_interactions[contract_cols]
    
    processed_interactions_path = os.path.join(output_dir, 'processed_interactions.csv')
    df_processed_interactions.to_csv(processed_interactions_path, index=False)
    print(f" - Processed interactions generated. Saved to {processed_interactions_path}")
    
    # --- USER-ITEM MATRIX CONSTRUCTION ---
    print("\nConstructing user-item interaction matrix...")
    
    # Aggregate strength for user-item pairs using log-like attempt bonus:
    # agg_strength = max(strengths) + 0.2 * (attempts_count - 1), capped at 5.0
    def aggregate_strength(group):
        base_max = group['interaction_strength'].max()
        count = len(group)
        agg = base_max + 0.2 * (count - 1)
        return min(5.0, agg)
        
    df_strength_agg = df_interactions.groupby(['user_id', 'resource_id']).apply(aggregate_strength).rename('strength').reset_index()
    
    # Pivot to matrix (rows=user_id, cols=resource_id)
    df_matrix = df_strength_agg.pivot(index='user_id', columns='resource_id', values='strength').fillna(0.0)
    
    interaction_matrix_path = os.path.join(output_dir, 'interaction_matrix.csv')
    df_matrix.to_csv(interaction_matrix_path)
    print(f" - User-Item matrix created. Shape: {df_matrix.shape}. Saved to {interaction_matrix_path}")
    
    # --- TRAIN / EVALUATION SPLIT PREPARATION ---
    print("\nSplitting interactions temporally (80% Train, 20% Eval)...")
    
    # Sort chronologically
    _interactions_df: pd.DataFrame = pd.DataFrame(df_processed_interactions)
    df_temporal = _interactions_df.sort_values(by='timestamp').copy()
    
    split_idx = int(len(df_temporal) * 0.8)
    df_train = df_temporal.iloc[:split_idx]
    df_eval = df_temporal.iloc[split_idx:]
    
    train_path = os.path.join(output_dir, 'train_interactions.csv')
    eval_path = os.path.join(output_dir, 'test_interactions.csv')
    
    df_train.to_csv(train_path, index=False)
    df_eval.to_csv(eval_path, index=False)
    
    print(f" - Temporal train interactions saved to {train_path} (Count: {len(df_train)})")
    print(f" - Temporal evaluation interactions saved to {eval_path} (Count: {len(df_eval)})")
    
    # --- PIPELINE VALIDATION CHECKS ---
    print("\nPerforming pipeline validation...")
    
    # Validate item resource IDs
    valid_catalog_ids = set()
    for item_type in ['lessons', 'quizzes', 'missions', 'games']:
        valid_catalog_ids.update(item['resource_id'] for item in catalog[item_type])
        
    invalid_item_ids = [rid for rid in df_processed_interactions['resource_id'] if rid not in valid_catalog_ids]
    if len(invalid_item_ids) > 0:
        print(f"CRITICAL ERROR: {len(invalid_item_ids)} interactions referenced invalid resource IDs not present in content catalog!")
        sys.exit(1)
    else:
        print(" - Validation OK: Every processed resource_id exists in content_catalog.json")
        
    # Validate user IDs
    valid_user_ids = set(df_users_raw['user_id'])
    invalid_user_ids = [uid for uid in df_processed_interactions['user_id'] if uid not in valid_user_ids]
    if len(invalid_user_ids) > 0:
        print(f"CRITICAL ERROR: {len(invalid_user_ids)} interactions referenced user_ids not present in user profiles!")
        sys.exit(1)
    else:
        print(" - Validation OK: Every processed user_id exists in users_synthetic.csv")
        
    # Validate no identifier normalization
    # Check that identifiers in processed frames are still string keys
    sample_user_key = df_users_processed.iloc[0]['user_id']
    sample_item_key = df_item_features.iloc[0]['resource_id']
    if not isinstance(sample_user_key, str) or sample_user_key.startswith('0.') or sample_user_key.startswith('1.'):
        print(f"CRITICAL ERROR: User ID was normalized: {sample_user_key}")
        sys.exit(1)
    if not isinstance(sample_item_key, str) or sample_item_key.startswith('0.') or sample_item_key.startswith('1.'):
        print(f"CRITICAL ERROR: Resource ID was normalized: {sample_item_key}")
        sys.exit(1)
    print(" - Validation OK: Identifiers were not accidentally normalized.")
    
    # Validate no NaN/inf in model matrices
    na_user_features = df_users_processed.drop(columns=['user_id']).isna().sum().sum()
    na_item_features = df_item_features.drop(columns=['resource_id', 'resource_type', 'sdg_id']).isna().sum().sum()
    na_matrix = df_matrix.isna().sum().sum()
    
    if na_user_features > 0 or na_item_features > 0 or na_matrix > 0:
        print(f"CRITICAL ERROR: NaN values detected in final model-ready matrices! "
              f"(Users NaNs: {na_user_features}, Items NaNs: {na_item_features}, Matrix NaNs: {na_matrix})")
        sys.exit(1)
    print(" - Validation OK: No NaN/inf values remain in final model matrices.")
    
    # Print metrics report
    print("\n" + "=" * 45)
    print("PREPROCESSING VALIDATION SUMMARY:")
    print("=" * 45)
    print(f"Raw Users Count:                {raw_user_count}")
    print(f"Raw Interactions Count:         {raw_interaction_count}")
    print(f"Processed Users Count:          {len(df_users_processed)}")
    print(f"Processed Interactions Count:   {len(df_processed_interactions)}")
    print(f"Item Features Count:            {len(df_item_features)}")
    print(f"Interaction Matrix Dimensions:  {df_matrix.shape}")
    print(f"Total Model User Features:      {len(df_users_processed.columns) - 1}")
    print(f"Total Model Item Features:      {len(df_item_features.columns) - 3}") # drops id, type, sdg_id string tags
    print(f"Train Interaction Count:        {len(df_train)}")
    print(f"Evaluation Interaction Count:   {len(df_eval)}")
    print("=" * 45)
    print("[SUCCESS] Preprocessing completed with no errors.")

if __name__ == '__main__':
    users_csv = 'ml/datasets/users_synthetic.csv'
    interactions_csv = 'ml/datasets/interactions_synthetic.csv'
    catalog_json = 'ml/datasets/content_catalog.json'
    processed_dir = 'ml/datasets/processed'
    
    run_preprocessing(users_csv, interactions_csv, catalog_json, processed_dir)
