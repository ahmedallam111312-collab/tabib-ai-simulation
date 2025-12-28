import sqlite3
import streamlit as st
from config import DB_NAME

class DatabaseManager:
    def __init__(self, db_path=DB_NAME):
        self.db_path = db_path

    def _get_connection(self):
        return sqlite3.connect(self.db_path, check_same_thread=False)

    @st.cache_data(ttl=3600)
    def search_diseases(_self, symptoms: list[str]) -> str:
        if not symptoms: return "No symptoms provided."

        active_symptoms = symptoms[-5:] # Look at last 5
        placeholders = ','.join('?' for _ in active_symptoms)
        
        # UPGRADED QUERY: 
        # Ranks diseases higher if you match a "Cardinal" (Important) symptom.
        query = f"""
        SELECT d.code, d.title, d.definition, 
               SUM(CASE WHEN df.is_cardinal = 1 THEN 3 ELSE 1 END) as score
        FROM diseases d
        JOIN disease_features df ON d.code = df.disease_code
        JOIN features f ON df.feature_id = f.id
        WHERE f.name IN ({placeholders})
        GROUP BY d.code
        ORDER BY score DESC
        LIMIT 8
        """

        conn = _self._get_connection()
        try:
            cursor = conn.cursor()
            cursor.execute(query, active_symptoms)
            results = cursor.fetchall()
            
            if not results: return "No exact matches."

            text = ""
            for code, title, definition, score in results:
                text += f"- [ICD-11: {code}] {title} (Score: {score})\n"
            return text

        except Exception as e:
            return f"DB Error: {e}"
        finally:
            conn.close()

db_manager = DatabaseManager()