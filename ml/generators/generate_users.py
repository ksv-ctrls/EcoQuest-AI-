import os
import argparse
import random
import csv
from datetime import datetime, timedelta

def set_seed(seed):
    random.seed(seed)

def generate_users(num_students=1000, seed=42, output_path=None):
    """
    Generates synthetic user demographic profiles with realistic personas and attribute correlations.
    """
    set_seed(seed)
    
    # Predefined pools
    learning_styles = ['interactive', 'reading', 'kinesthetic', 'analytic']
    personality_types = ['explorer', 'achiever', 'socializer', 'creator']
    personas = ['Explorer', 'Competitive', 'Practical', 'Academic', 'Casual']
    
    sdg_ids = [f"sdg-{i}" for i in range(1, 18)]
    
    habits_pool = [
        "shorter-showers", "recycle-sorting", "byo-bag", "meat-free-meals",
        "unplug-standby", "led-bulbs", "plant-native", "public-transit",
        "plastic-free-bottle", "water-harvesting"
    ]
    
    education_levels = ['primary', 'secondary', 'university', 'other']
    
    users = []
    
    # Start simulating user signups over time
    base_date = datetime.now() - timedelta(days=190)
    
    for i in range(1, num_students + 1):
        user_id = f"user_{i}"
        display_name = f"Student_{i}"
        
        # Decide persona first to guide correlations
        # Explorer: 20%, Competitive: 20%, Practical: 20%, Academic: 20%, Casual: 20%
        persona = random.choice(personas)
        
        # Age distribution based on education/persona (more students, fewer older adults)
        # We model age realistically: peak around 12-24
        rand_val = random.random()
        if rand_val < 0.15:
            age = random.randint(10, 12)  # Primary school
        elif rand_val < 0.55:
            age = random.randint(13, 18)  # Secondary school
        elif rand_val < 0.85:
            age = random.randint(19, 25)  # University
        else:
            age = random.randint(26, 60)  # Working professionals / other
            
        # Correlate Education with Age
        if age <= 12:
            education = 'primary'
        elif age <= 18:
            education = 'secondary'
        elif age <= 25:
            education = random.choices(['university', 'other'], weights=[0.85, 0.15])[0]
        else:
            education = random.choices(['university', 'other'], weights=[0.60, 0.40])[0]
            
        # Correlate Learning Style and Personality with Persona
        if persona == 'Academic':
            learning_style = random.choices(learning_styles, weights=[0.1, 0.5, 0.1, 0.3])[0]  # reading/analytic dominant
            personality_type = random.choices(personality_types, weights=[0.1, 0.7, 0.1, 0.1])[0]  # achiever dominant
        elif persona == 'Competitive':
            learning_style = random.choices(learning_styles, weights=[0.3, 0.1, 0.1, 0.5])[0]  # analytic/interactive dominant
            personality_type = random.choices(personality_types, weights=[0.1, 0.8, 0.05, 0.05])[0]  # achiever dominant
        elif persona == 'Practical':
            learning_style = random.choices(learning_styles, weights=[0.1, 0.1, 0.7, 0.1])[0]  # kinesthetic dominant
            personality_type = random.choices(personality_types, weights=[0.1, 0.1, 0.1, 0.7])[0]  # creator dominant
        elif persona == 'Explorer':
            learning_style = random.choices(learning_styles, weights=[0.6, 0.2, 0.1, 0.1])[0]  # interactive dominant
            personality_type = random.choices(personality_types, weights=[0.7, 0.1, 0.1, 0.1])[0]  # explorer dominant
        else:  # Casual
            learning_style = random.choices(learning_styles, weights=[0.4, 0.3, 0.1, 0.2])[0]  # mixed
            personality_type = random.choices(personality_types, weights=[0.2, 0.1, 0.6, 0.1])[0]  # socializer dominant
            
        # SDG Focus selection (users choose 1-3 favorite SDGs during onboarding)
        # Some SDGs are more popular in general (e.g. Clean Water - 6, Climate - 13, Land - 15, Cities - 11)
        weights = [1.0] * 17
        weights[5] = 2.0   # SDG 6 (Clean water) is popular
        weights[10] = 1.5  # SDG 11 (Cities)
        weights[12] = 2.5  # SDG 13 (Climate) is very popular
        weights[14] = 2.0  # SDG 15 (Life on land)
        
        num_sdgs = random.randint(1, 3)
        fav_sdgs = random.choices(sdg_ids, weights=weights, k=num_sdgs)
        fav_sdgs = list(set(fav_sdgs))  # Ensure unique elements
        favorite_sdgs_str = ",".join(fav_sdgs)
        
        # Sustainability habits selection (1-4 habits)
        num_habits = random.randint(1, 4)
        habits = random.sample(habits_pool, k=num_habits)
        sustainability_habits_str = ",".join(habits)
        
        # Signup timestamp simulation
        signup_offset = random.randint(0, 10)  # staggered signup
        signup_time = base_date + timedelta(days=signup_offset, hours=random.randint(0, 23), minutes=random.randint(0, 59))
        
        # Initial placeholder values for dynamic interaction fields
        # These will be updated realistically after simulating 180 days of activity
        users.append({
            'user_id': user_id,
            'display_name': display_name,
            'age': age,
            'education': education,
            'learning_style': learning_style,
            'personality_type': personality_type,
            'favorite_sdgs': favorite_sdgs_str,
            'impact_areas': favorite_sdgs_str,
            'sustainability_habits': sustainability_habits_str,
            'persona': persona,
            'level': 1,
            'xp': 0,
            'eco_coins': 0,
            'skill_climate': 50.0,
            'skill_water': 50.0,
            'skill_biodiversity': 50.0,
            'skill_waste': 50.0,
            'skill_energy': 50.0,
            'time_spent_learning_minutes': 0,
            'streak_days': 0,
            'account_created_at': signup_time.isoformat() + "Z"
        })
        
    if output_path:
        os.makedirs(os.path.dirname(output_path), exist_ok=True)
        keys = users[0].keys()
        with open(output_path, 'w', newline='', encoding='utf-8') as f:
            dict_writer = csv.DictWriter(f, fieldnames=keys)
            dict_writer.writeheader()
            dict_writer.writerows(users)
            
    return users

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description="Generate synthetic EcoQuest user profiles.")
    parser.add_argument('--students', type=int, default=1000, help="Number of students to generate.")
    parser.add_argument('--seed', type=int, default=42, help="Random seed for reproducibility.")
    parser.add_argument('--output', type=str, default='ml/datasets/users_synthetic_base.csv', help="Output CSV path.")
    args = parser.parse_args()
    
    users = generate_users(num_students=args.students, seed=args.seed, output_path=args.output)
    print(f"Successfully generated {len(users)} base user profiles and saved to {args.output}")
