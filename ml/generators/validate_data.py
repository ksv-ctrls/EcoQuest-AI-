import os
import csv
import json
import sys

def validate(users_path, interactions_path, catalog_path):
    print("=== ECOQUEST SYNTHETIC DATASET VALIDATION ===")
    
    # 1. Load valid IDs from content catalog
    if not os.path.exists(catalog_path):
        print(f"Error: Content catalog not found at {catalog_path}")
        sys.exit(1)
        
    with open(catalog_path, 'r', encoding='utf-8') as f:
        catalog = json.load(f)
        
    valid_ids = set()
    valid_lessons = set(item['resource_id'] for item in catalog['lessons'])
    valid_quizzes = set(item['resource_id'] for item in catalog['quizzes'])
    valid_missions = set(item['resource_id'] for item in catalog['missions'])
    valid_games = set(item['resource_id'] for item in catalog['games'])
    
    valid_ids.update(valid_lessons)
    valid_ids.update(valid_quizzes)
    valid_ids.update(valid_missions)
    valid_ids.update(valid_games)
    
    print(f"Loaded {len(valid_ids)} valid resource IDs from content catalog:")
    print(f" - Lessons: {len(valid_lessons)}")
    print(f" - Quizzes: {len(valid_quizzes)}")
    print(f" - Missions: {len(valid_missions)}")
    print(f" - Games: {len(valid_games)}")
    
    # 2. Load Users
    if not os.path.exists(users_path):
        print(f"Error: Users dataset not found at {users_path}")
        sys.exit(1)
        
    users = []
    persona_counts = {}
    style_counts = {}
    user_missing_counts = {}
    
    with open(users_path, 'r', encoding='utf-8') as f:
        reader = csv.DictReader(f)
        headers = reader.fieldnames or []
        for h in headers:
            user_missing_counts[h] = 0
            
        for row in reader:
            users.append(row)
            # Count personas
            p = row['persona']
            persona_counts[p] = persona_counts.get(p, 0) + 1
            # Count learning styles
            style = row['learning_style']
            style_counts[style] = style_counts.get(style, 0) + 1
            
            # Count missing values
            for k, v in row.items():
                if v == '' or v is None:
                    user_missing_counts[k] += 1
                    
    num_students = len(users)
    print(f"\nUsers validation:")
    print(f" - Total students: {num_students}")
    print(f" - Personas distribution: {persona_counts}")
    print(f" - Learning styles distribution: {style_counts}")
    print(f" - Missing values counts: {user_missing_counts}")
    
    # 3. Load Interactions
    if not os.path.exists(interactions_path):
        print(f"Error: Interactions dataset not found at {interactions_path}")
        sys.exit(1)
        
    interactions = []
    type_counts = {}
    res_type_counts = {}
    sdg_counts = {}
    active_users = set()
    quiz_scores = []
    completed_count = 0
    total_quizzes_or_missions = 0
    interactions_missing_counts = {}
    invalid_ids_found = []
    
    with open(interactions_path, 'r', encoding='utf-8') as f:
        reader = csv.DictReader(f)
        headers = reader.fieldnames or []
        for h in headers:
            interactions_missing_counts[h] = 0
            
        for row in reader:
            interactions.append(row)
            u_id = row['user_id']
            r_id = row['resource_id']
            i_type = row['interaction_type']
            r_type = row['resource_type']
            sdg_id = row['sdg_id']
            completed = row['completed']
            
            # Track active users
            active_users.add(u_id)
            
            # Check for invalid IDs
            if r_id not in valid_ids:
                invalid_ids_found.append((r_id, i_type, u_id))
                
            # Count types
            type_counts[i_type] = type_counts.get(i_type, 0) + 1
            res_type_counts[r_type] = res_type_counts.get(r_type, 0) + 1
            sdg_counts[sdg_id] = sdg_counts.get(sdg_id, 0) + 1
            
            # Scores analysis for quizzes
            if i_type == 'quiz' and row['score'] != '':
                quiz_scores.append(float(row['score']))
                
            # Completion counts
            if completed == 'true':
                completed_count += 1
                
            # Count missing values
            for k, v in row.items():
                if v == '' or v is None:
                    # Some fields can be empty/null by design (e.g. score for lessons)
                    interactions_missing_counts[k] += 1
                    
    num_interactions = len(interactions)
    avg_interactions = num_interactions / num_students if num_students > 0 else 0
    completion_rate = (completed_count / num_interactions) * 100 if num_interactions > 0 else 0
    avg_quiz_score = sum(quiz_scores) / len(quiz_scores) if quiz_scores else 0
    
    print(f"\nInteractions validation:")
    print(f" - Total interactions: {num_interactions}")
    print(f" - Average interactions per student: {avg_interactions:.2f}")
    print(f" - Active students in interactions logs: {len(active_users)}")
    print(f" - Interactions by type: {type_counts}")
    print(f" - Interactions by resource type: {res_type_counts}")
    print(f" - Overall completion rate: {completion_rate:.2f}%")
    print(f" - Average quiz score (0-5 scale): {avg_quiz_score:.2f}")
    print(f" - SDG distribution: {dict(sorted(sdg_counts.items()))}")
    print(f" - Missing fields counts: {interactions_missing_counts}")
    
    # 4. Enforce resource ID validation rule
    if invalid_ids_found:
        print(f"\nCRITICAL ERROR: {len(invalid_ids_found)} invalid resource IDs detected in interaction logs!")
        for invalid_id, itype, uid in invalid_ids_found[:10]:
            print(f" - Invalid ID: '{invalid_id}' (Type: '{itype}', User: '{uid}')")
        if len(invalid_ids_found) > 10:
            print(f" - ... and {len(invalid_ids_found) - 10} more.")
        sys.exit(1)
    else:
        print("\n[OK] Success: All simulated resource IDs are validated and exist in content catalog.")
        
    print("[SUCCESS] Success: Validation complete with no critical errors.")

if __name__ == '__main__':
    users_csv = 'ml/datasets/users_synthetic.csv'
    interactions_csv = 'ml/datasets/interactions_synthetic.csv'
    catalog_json = 'ml/datasets/content_catalog.json'
    
    validate(users_csv, interactions_csv, catalog_json)
