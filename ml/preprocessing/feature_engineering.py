import numpy as np
import pandas as pd

class CustomMinMaxScaler:
    """
    A reproducible MinMaxScaler implemented using pandas and numpy,
    designed to eliminate external library dependencies.
    """
    def __init__(self):
        self.mins = {}
        self.maxs = {}
        
    def fit(self, df, columns):
        for col in columns:
            self.mins[col] = float(df[col].min())
            self.maxs[col] = float(df[col].max())
            
    def transform(self, df, columns):
        df_out = df.copy()
        for col in columns:
            min_val = self.mins.get(col, 0.0)
            max_val = self.maxs.get(col, 1.0)
            range_val = max_val - min_val
            if range_val == 0:
                df_out[col] = 0.0
            else:
                df_out[col] = (df_out[col] - min_val) / range_val
        return df_out
        
    def fit_transform(self, df, columns):
        self.fit(df, columns)
        return self.transform(df, columns)


def encode_ordinal_education(education_series):
    """
    Maps education strings to ordered integers based on the data contract:
    primary = 1, secondary = 2, university = 3, other = 0
    """
    mapping = {'primary': 1, 'secondary': 2, 'university': 3, 'other': 0}
    return education_series.map(lambda x: mapping.get(str(x).lower().strip(), 0))


def encode_ordinal_difficulty(difficulty_series):
    """
    Maps difficulty strings (for both lessons/quizzes/missions and games) to integers:
    easy/beginner = 1, medium/intermediate = 2, hard/advanced = 3, other = 1
    """
    def map_val(val):
        val_str = str(val).lower().strip()
        if val_str in ['easy', 'beginner']:
            return 1
        elif val_str in ['medium', 'intermediate']:
            return 2
        elif val_str in ['hard', 'advanced']:
            return 3
        return 1
    return difficulty_series.map(map_val)


def generate_one_hot(df, column, prefix=None):
    """
    Helper function to generate one-hot encoded columns for nominal categories.
    """
    if prefix is None:
        prefix = column
    return pd.get_dummies(df[column], prefix=prefix, dtype=float)


def generate_multi_hot(series, all_categories, prefix):
    """
    Converts a series of comma-separated strings (like favorite SDGs or habits)
    into a multi-hot encoded DataFrame.
    """
    rows = []
    for val in series:
        row = {f"{prefix}_{cat}": 0.0 for cat in all_categories}
        if pd.notna(val) and val != '':
            items = [item.strip() for item in str(val).split(',') if item.strip()]
            for item in items:
                col_name = f"{prefix}_{item}"
                if col_name in row:
                    row[col_name] = 1.0
        rows.append(row)
    return pd.DataFrame(rows)


def calculate_interaction_strength(row):
    """
    Calculates the implicit feedback strength score for a single interaction.
    Weighting Strategy:
    - Base interaction score = 1.0
    - Lesson:
      - completed = true: 2.0
      - completed = false / read: 1.0
    - Quiz:
      - base: 1.0
      - completed = true: 2.0
      - accuracy bonus: +0.5 * (accuracy / 100.0)
    - Mission:
      - status 'submitted': 1.5
      - status 'completed' / 'approved': 4.0
      - status 'rejected': 0.5
    - Game:
      - base: 2.0
      - score bonus: +0.5 if score > 700 else +0.0
    """
    int_type = str(row['interaction_type']).lower().strip()
    completed = str(row['completed']).lower().strip() == 'true'
    
    if int_type == 'lesson':
        return 2.0 if completed else 1.0
        
    elif int_type == 'quiz':
        acc_str = row['accuracy']
        accuracy = float(acc_str) if pd.notna(acc_str) and acc_str != '' else 0.0
        base = 2.0 if completed else 1.0
        return base + 0.5 * (accuracy / 100.0)
        
    elif int_type == 'mission':
        status = str(row['status']).lower().strip()
        if status in ['completed', 'approved']:
            return 4.0
        elif status == 'submitted':
            return 1.5
        elif status == 'rejected':
            return 0.5
        return 1.0
        
    elif int_type == 'game':
        score_str = row['score']
        score = float(score_str) if pd.notna(score_str) and score_str != '' else 0.0
        bonus = 0.5 if score > 700 else 0.0
        return 2.0 + bonus
        
    return 1.0
