class PatientMemory:
    def __init__(self):
        self.confirmed = []
        self.negated = []
        self.last_question = ""
        # 👇 THIS WAS MISSING BEFORE 👇
        self.history = [] 

    def update_symptoms(self, new_confirmed, new_negated, remove_list):
        # Add new confirmed symptoms (avoid duplicates)
        for s in new_confirmed:
            if s not in self.confirmed and s not in self.negated:
                self.confirmed.append(s)

        # Add new negated symptoms
        for s in new_negated:
            if s not in self.negated and s not in self.confirmed:
                self.negated.append(s)

        # Remove symptoms if the AI realized it made a mistake
        for s in remove_list:
            if s in self.confirmed:
                self.confirmed.remove(s)
            if s in self.negated:
                self.negated.remove(s)

    def get_history_str(self):
        # 👇 NOW WE CAN READ THE FULL STORY 👇
        if not self.history:
            return "No history yet."
            
        history_text = ""
        for turn in self.history:
            role = "Patient" if turn["role"] == "user" else "Doctor"
            history_text += f"{role}: {turn['content']}\n"
            
        return history_text