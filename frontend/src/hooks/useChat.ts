import { useState } from 'react';
import axios from 'axios';
import { Message, ChatResponse, LabResult, Vitals, TestRequest } from '../types';

const API_URL = 'http://localhost:8000';

export const useChat = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [sessionId, setSessionId] = useState<string>('');
  const [diagnosis, setDiagnosis] = useState<ChatResponse['diagnosis_data'] | null>(null);
  const [requestedTests, setRequestedTests] = useState<TestRequest[]>([]);

  const sendMessage = async (
    text: string,
    vitals?: Vitals,
    labs?: LabResult[]
  ) => {
    // 1. Add User Message UI
    const userMsg: Message = { role: 'user', content: text };
    setMessages((prev) => [...prev, userMsg]);
    setIsLoading(true);

    try {
      // 2. Send to Backend
      const response = await axios.post<ChatResponse>(`${API_URL}/chat`, {
        session_id: sessionId || undefined,
        message: text,
        language: "English",
        vitals: vitals,
        labs: labs
      });

      const data = response.data;
      if (data.session_id) setSessionId(data.session_id);

      // ============================================================
      // 🧠 LOGIC: Format the AI reply to avoid [object Object]
      // ============================================================
      let finalReply = data.reply;

      // Check if we have requested tests
      if (data.requested_tests && Array.isArray(data.requested_tests) && data.requested_tests.length > 0) {

        // Save to state for the Sidebar
        setRequestedTests(data.requested_tests);

        finalReply += "\n\n📋 **Requested Tests:**";

        // Loop through the list
        data.requested_tests.forEach((test: any) => {

          let testName = "";
          let rationale = "";

          // 🛡️ DEFENSIVE CODING: Check what 'test' actually is
          if (typeof test === 'string') {
            // Case A: It is a simple string (Legacy)
            testName = test;
          }
          else if (typeof test === 'object' && test !== null) {
            // Case B: It is an Object (New Backend)
            // We explicitly extract the 'name' property. 
            // If 'name' is missing, we use a fallback to prevent [object Object]
            testName = test.name || "Unnamed Test";
            rationale = test.rationale || "";
          }
          else {
            // Case C: Garbage data
            testName = "Invalid Data";
          }

          // Construct the string line
          finalReply += `\n• ${testName}`;
          if (rationale) {
            finalReply += ` (${rationale})`;
          }
        });

        // Add urgency indicator
        if (data.urgency === 'STAT') {
          finalReply = `🚨 **URGENT** ${finalReply}`;
        }
      }
      // ============================================================

      // 3. Add AI Message UI
      const aiMsg: Message = { role: 'assistant', content: finalReply };
      setMessages((prev) => [...prev, aiMsg]);

      // 4. Update Diagnosis State
      if (data.diagnosis_data) {
        setDiagnosis(data.diagnosis_data);
      }

    } catch (error) {
      console.error("Chat Error:", error);
      const errorMsg: Message = { role: 'assistant', content: "⚠️ Connection Error. Is the backend running?" };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  const resetChat = () => {
    setMessages([]);
    setSessionId('');
    setDiagnosis(null);
    setRequestedTests([]);
  };

  return {
    messages,
    sendMessage,
    isLoading,
    diagnosis,
    resetChat,
    requestedTests
  };
};