import os
import argparse
import random
import csv
import json
from datetime import datetime, timedelta

def set_seed(seed):
    random.seed(seed)

def load_catalog(catalog_path):
    with open(catalog_path, 'r', encoding='utf-8') as f:
        return json.load(f)

def load_base_users(users_path):
    users = []
    with open(users_path, 'r', encoding='utf-8') as f:
        reader = csv.DictReader(f)
        for row in reader:
            # Parse types
            row['age'] = int(row['age'])
            row['level'] = int(row['level'])
            row['xp'] = int(row['xp'])
            row['eco_coins'] = int(row['eco_coins'])
            row['skill_climate'] = float(row['skill_climate'])
            row['skill_water'] = float(row['skill_water'])
            row['skill_biodiversity'] = float(row['skill_biodiversity'])
            row['skill_waste'] = float(row['skill_waste'])
            row['skill_energy'] = float(row['skill_energy'])
            row['time_spent_learning_minutes'] = int(row['time_spent_learning_minutes'])
            row['streak_days'] = int(row['streak_days'])
            row['favorite_sdgs'] = row['favorite_sdgs'].split(',') if row['favorite_sdgs'] else []
            row['impact_areas'] = row['impact_areas'].split(',') if row['impact_areas'] else []
            row['sustainability_habits'] = row['sustainability_habits'].split(',') if row['sustainability_habits'] else []
            users.append(row)
    return users

def simulate_interactions(users, catalog, days=180, seed=42, output_interactions_path=None, output_users_path=None):
    set_seed(seed)
    
    # Parse catalog
    lessons = catalog['lessons']
    quizzes = catalog['quizzes']
    missions = catalog['missions']
    games = catalog['games']
    
    lessons_dict = {item['resource_id']: item for item in lessons}
    quizzes_dict = {item['resource_id']: item for item in quizzes}
    missions_dict = {item['resource_id']: item for item in missions}
    games_dict = {item['resource_id']: item for item in games}
    
    # Build related mappings
    lesson_to_quiz = {}
    for q_id, q in quizzes_dict.items():
        l_id = q.get('related_lesson_id')
        if l_id:
            lesson_to_quiz[l_id] = q_id
            
    # Simulation calendar setup
    start_date = datetime.now() - timedelta(days=days)
    
    # User dynamic states tracking
    user_states = {}
    for u in users:
        user_states[u['user_id']] = {
            'completed_lessons': set(),
            'completed_quizzes': set(),
            'completed_missions': set(),
            'completed_games': set(),
            'quiz_attempts': {},  # quiz_id -> count
            'game_plays': {},     # game_id -> list of scores
            'active_days': set(), # set of date strings (YYYY-MM-DD)
            'xp': 0,
            'eco_coins': 0,
            'skills': {
                'climate': 50.0,
                'water': 50.0,
                'biodiversity': 50.0,
                'waste': 50.0,
                'energy': 50.0
            },
            'time_spent': 0
        }
        
    interactions = []
    
    # Daily loop
    for d in range(days):
        current_day = start_date + timedelta(days=d)
        day_str = current_day.strftime('%Y-%m-%d')
        
        for u in users:
            u_id = u['user_id']
            persona = u['persona']
            fav_sdgs = u['favorite_sdgs']
            
            # 1. Login probability by persona
            if persona == 'Academic':
                login_prob = 0.45
            elif persona == 'Competitive':
                login_prob = 0.65
            elif persona == 'Practical':
                login_prob = 0.40
            elif persona == 'Explorer':
                login_prob = 0.35
            else:  # Casual
                login_prob = 0.12
                
            if random.random() > login_prob:
                continue
                
            # Log active day
            state = user_states[u_id]
            state['active_days'].add(day_str)
            
            # Number of activities in this session
            if persona == 'Competitive':
                num_activities = random.choices([1, 2, 3, 4], weights=[0.2, 0.4, 0.3, 0.1])[0]
            elif persona == 'Academic':
                num_activities = random.choices([1, 2, 3], weights=[0.3, 0.5, 0.2])[0]
            elif persona == 'Casual':
                num_activities = 1
            else:
                num_activities = random.choices([1, 2, 3], weights=[0.4, 0.4, 0.2])[0]
                
            # Simulate activities sequential order
            session_time = current_day.replace(hour=random.randint(8, 21), minute=random.randint(0, 59))
            
            for act in range(num_activities):
                # Increment time slightly between activities
                session_time += timedelta(minutes=random.randint(10, 45))
                timestamp_str = session_time.isoformat() + "Z"
                
                # Pick interaction type weights
                # Academic: high lessons/quizzes
                # Competitive: high quizzes/games
                # Practical: high missions
                # Explorer: balanced
                # Casual: balanced
                if persona == 'Academic':
                    weights = [0.4, 0.4, 0.1, 0.1]
                elif persona == 'Competitive':
                    weights = [0.2, 0.4, 0.1, 0.3]
                elif persona == 'Practical':
                    weights = [0.15, 0.15, 0.55, 0.15]
                elif persona == 'Explorer':
                    weights = [0.25, 0.25, 0.25, 0.25]
                else:  # Casual
                    weights = [0.3, 0.3, 0.2, 0.2]
                    
                int_type = random.choices(['lesson', 'quiz', 'mission', 'game'], weights=weights)[0]
                
                # Filter items by SDG preference (70% favorite SDGs vs 30% others)
                use_fav_sdg = (random.random() < 0.7) and len(fav_sdgs) > 0
                
                def filter_items(item_list):
                    if use_fav_sdg:
                        subset = [x for x in item_list if x['sdg_id'] in fav_sdgs]
                        if subset: return subset
                    return item_list
                
                if int_type == 'lesson':
                    candidates = filter_items(lessons)
                    # Prefer uncompleted lessons
                    uncompleted = [x for x in candidates if x['resource_id'] not in state['completed_lessons']]
                    chosen = random.choice(uncompleted) if uncompleted else random.choice(candidates)
                    r_id = chosen['resource_id']
                    
                    # Update states
                    state['completed_lessons'].add(r_id)
                    xp_gain = 50
                    coins_gain = 10
                    state['xp'] += xp_gain
                    state['eco_coins'] += coins_gain
                    state['time_spent'] += chosen.get('duration_minutes', 10)
                    
                    # Skill updates
                    topic = chosen['topic']
                    if topic in state['skills']:
                        state['skills'][topic] = min(100.0, state['skills'][topic] + 5.0)
                        
                    interactions.append({
                        'user_id': u_id,
                        'timestamp': timestamp_str,
                        'interaction_type': 'lesson',
                        'resource_id': r_id,
                        'resource_type': 'lesson',
                        'sdg_id': chosen['sdg_id'],
                        'difficulty': chosen['difficulty'],
                        'score': '',
                        'accuracy': '',
                        'time_taken_seconds': '',
                        'completed': 'true',
                        'status': '',
                        'has_image': '',
                        'attempt_number': ''
                    })
                    
                elif int_type == 'quiz':
                    candidates = filter_items(quizzes)
                    # Check if there is an uncompleted quiz for a completed lesson
                    quiz_candidates = []
                    for l_id in state['completed_lessons']:
                        q_id = lesson_to_quiz.get(l_id)
                        if q_id and q_id in quizzes_dict:
                            quiz_candidates.append(quizzes_dict[q_id])
                            
                    if quiz_candidates:
                        # Prefer related quiz
                        chosen = random.choice(quiz_candidates)
                    else:
                        chosen = random.choice(candidates)
                        
                    r_id = chosen['resource_id']
                    state['completed_quizzes'].add(r_id)
                    
                    # Attempt number track
                    attempts = state['quiz_attempts'].get(r_id, 0) + 1
                    state['quiz_attempts'][r_id] = attempts
                    
                    # Score accuracy simulation with correlations
                    if persona == 'Academic':
                        base_acc = random.randint(75, 95)
                    elif persona == 'Competitive':
                        base_acc = random.randint(70, 92)
                    elif persona == 'Casual':
                        base_acc = random.randint(45, 75)
                    else:
                        base_acc = random.randint(60, 85)
                        
                    # Learning improvement: if they completed corresponding lesson, boost accuracy
                    rel_lesson = chosen.get('related_lesson_id')
                    if rel_lesson and rel_lesson in state['completed_lessons']:
                        base_acc += 15
                        
                    # Attempt boost (improves with repetition)
                    base_acc += (attempts - 1) * 7
                    
                    # Cap accuracy
                    accuracy = min(100.0, max(20.0, float(base_acc + random.randint(-8, 8))))
                    
                    # Score (assuming 5 questions)
                    score = round(5.0 * (accuracy / 100.0), 1)
                    
                    # XP & coins
                    xp_gain = int(score * 10)
                    coins_gain = int(score * 4)
                    state['xp'] += xp_gain
                    state['eco_coins'] += coins_gain
                    time_sec = random.randint(45, 180)
                    state['time_spent'] += int(time_sec / 60)
                    
                    # Skill updates based on accuracy
                    topic = chosen['topic']
                    if topic in state['skills']:
                        if accuracy >= 80:
                            state['skills'][topic] = min(100.0, state['skills'][topic] + 15.0)
                        elif accuracy >= 50:
                            state['skills'][topic] = min(100.0, state['skills'][topic] + 5.0)
                        else:
                            state['skills'][topic] = max(0.0, state['skills'][topic] - 5.0)
                            
                    interactions.append({
                        'user_id': u_id,
                        'timestamp': timestamp_str,
                        'interaction_type': 'quiz',
                        'resource_id': r_id,
                        'resource_type': 'quiz',
                        'sdg_id': chosen['sdg_id'],
                        'difficulty': chosen['difficulty'],
                        'score': score,
                        'accuracy': accuracy,
                        'time_taken_seconds': time_sec,
                        'completed': 'true' if accuracy >= 60 else 'false',
                        'status': '',
                        'has_image': '',
                        'attempt_number': attempts
                    })
                    
                elif int_type == 'mission':
                    candidates = filter_items(missions)
                    uncompleted = [x for x in candidates if x['resource_id'] not in state['completed_missions']]
                    chosen = random.choice(uncompleted) if uncompleted else random.choice(candidates)
                    r_id = chosen['resource_id']
                    
                    # Mission outcomes: usually completed (approved)
                    # Casual / Explorer might leave it submitted or get rejected occasionally
                    if persona == 'Casual' and random.random() < 0.15:
                        status = 'rejected'
                    elif random.random() < 0.08:
                        status = 'submitted'
                    else:
                        status = 'completed'
                        
                    is_done = status == 'completed'
                    if is_done:
                        state['completed_missions'].add(r_id)
                        xp_gain = chosen.get('xp_reward', 150)
                        coins_gain = chosen.get('ecoCoinReward', 75)
                        state['xp'] += xp_gain
                        state['eco_coins'] += coins_gain
                        state['time_spent'] += chosen.get('duration_minutes', 120)
                        
                        topic = chosen['topic']
                        if topic in state['skills']:
                            state['skills'][topic] = min(100.0, state['skills'][topic] + 20.0)
                            
                    has_img = 'true' if (random.random() < 0.75 and is_done) else 'false'
                    
                    interactions.append({
                        'user_id': u_id,
                        'timestamp': timestamp_str,
                        'interaction_type': 'mission',
                        'resource_id': r_id,
                        'resource_type': 'mission',
                        'sdg_id': chosen['sdg_id'],
                        'difficulty': chosen['difficulty'],
                        'score': '',
                        'accuracy': '',
                        'time_taken_seconds': '',
                        'completed': 'true' if is_done else 'false',
                        'status': status,
                        'has_image': has_img,
                        'attempt_number': ''
                    })
                    
                elif int_type == 'game':
                    candidates = filter_items(games)
                    chosen = random.choice(candidates)
                    r_id = chosen['resource_id']
                    
                    state['completed_games'].add(r_id)
                    plays = state['game_plays'].get(r_id, [])
                    
                    # Game score calculation with correlations
                    if persona == 'Competitive':
                        score = random.randint(500, 1200)
                    elif persona == 'Casual':
                        score = random.randint(150, 600)
                    else:
                        score = random.randint(300, 900)
                        
                    plays.append(score)
                    state['game_plays'][r_id] = plays
                    
                    xp_gain = chosen.get('xp_reward', 100)
                    coins_gain = chosen.get('ecoCoinReward', 50)
                    state['xp'] += xp_gain
                    state['eco_coins'] += coins_gain
                    
                    # Game length
                    state['time_spent'] += 10
                    
                    # Skill updates
                    topic = chosen['topic']
                    if topic in state['skills']:
                        state['skills'][topic] = min(100.0, state['skills'][topic] + 8.0)
                        
                    interactions.append({
                        'user_id': u_id,
                        'timestamp': timestamp_str,
                        'interaction_type': 'game',
                        'resource_id': r_id,
                        'resource_type': 'game',
                        'sdg_id': chosen['sdg_id'],
                        'difficulty': chosen['difficulty'],
                        'score': score,
                        'accuracy': '',
                        'time_taken_seconds': random.randint(180, 600),
                        'completed': 'true',
                        'status': '',
                        'has_image': '',
                        'attempt_number': len(plays)
                    })

    # Update User Profiles dynamic fields to match simulated states
    for u in users:
        u_id = u['user_id']
        state = user_states[u_id]
        
        # Calculate level: 1 + XP // 1000
        u['level'] = max(1, 1 + state['xp'] // 1000)
        u['xp'] = state['xp']
        u['eco_coins'] = state['eco_coins']
        u['time_spent_learning_minutes'] = state['time_spent']
        
        # Skill scores update
        u['skill_climate'] = round(state['skills']['climate'], 1)
        u['skill_water'] = round(state['skills']['water'], 1)
        u['skill_biodiversity'] = round(state['skills']['biodiversity'], 1)
        u['skill_waste'] = round(state['skills']['waste'], 1)
        u['skill_energy'] = round(state['skills']['energy'], 1)
        
        # Calculate current streak on the final day of simulation (Day 180)
        final_day = start_date + timedelta(days=days - 1)
        streak = 0
        check_day = final_day
        
        # Check active days backwards from final day
        while True:
            day_str = check_day.strftime('%Y-%m-%d')
            if day_str in state['active_days']:
                streak += 1
                check_day -= timedelta(days=1)
            else:
                # If they didn't log in today, check if they logged in yesterday to keep the active streak alive
                if streak == 0:
                    yesterday = final_day - timedelta(days=1)
                    yesterday_str = yesterday.strftime('%Y-%m-%d')
                    if yesterday_str in state['active_days']:
                        check_day = yesterday
                        continue
                break
                
        u['streak_days'] = streak
        
        # Convert favorite_sdgs back to comma-separated string for output
        u['favorite_sdgs'] = ",".join(u['favorite_sdgs'])
        u['impact_areas'] = ",".join(u['impact_areas'])
        u['sustainability_habits'] = ",".join(u['sustainability_habits'])

    # Sort interactions by timestamp so it's a clean timeline
    interactions.sort(key=lambda x: x['timestamp'])

    # Write interactions output
    if output_interactions_path:
        os.makedirs(os.path.dirname(output_interactions_path), exist_ok=True)
        keys = ['user_id', 'timestamp', 'interaction_type', 'resource_id', 'resource_type', 
                'sdg_id', 'difficulty', 'score', 'accuracy', 'time_taken_seconds', 
                'completed', 'status', 'has_image', 'attempt_number']
        with open(output_interactions_path, 'w', newline='', encoding='utf-8') as f:
            writer = csv.DictWriter(f, fieldnames=keys)
            writer.writeheader()
            writer.writerows(interactions)

    # Write users final dynamic profile output
    if output_users_path:
        os.makedirs(os.path.dirname(output_users_path), exist_ok=True)
        keys = users[0].keys()
        with open(output_users_path, 'w', newline='', encoding='utf-8') as f:
            writer = csv.DictWriter(f, fieldnames=keys)
            writer.writeheader()
            writer.writerows(users)

    return interactions

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description="Simulate student interactions and update profile states.")
    parser.add_argument('--users_input', type=str, default='ml/datasets/users_synthetic_base.csv', help="Input path to base users.")
    parser.add_argument('--catalog', type=str, default='ml/datasets/content_catalog.json', help="Content catalog path.")
    parser.add_argument('--days', type=int, default=180, help="Number of simulation days.")
    parser.add_argument('--seed', type=int, default=42, help="Random seed.")
    parser.add_argument('--output_interactions', type=str, default='ml/datasets/interactions_synthetic.csv', help="Output interactions CSV path.")
    parser.add_argument('--output_users', type=str, default='ml/datasets/users_synthetic.csv', help="Output users CSV path.")
    args = parser.parse_args()
    
    print(f"Loading base users from {args.users_input}...")
    users = load_base_users(args.users_input)
    print(f"Loading content catalog from {args.catalog}...")
    catalog = load_catalog(args.catalog)
    
    print(f"Starting simulation of {args.days} days of interactions for {len(users)} users...")
    interactions = simulate_interactions(
        users=users,
        catalog=catalog,
        days=args.days,
        seed=args.seed,
        output_interactions_path=args.output_interactions,
        output_users_path=args.output_users
    )
    print(f"Successfully simulated {len(interactions)} interactions.")
    print(f"Saved interactions to {args.output_interactions}")
    print(f"Saved updated user profiles to {args.output_users}")
