# 🪞 InterviewMirror AI

**InterviewMirror AI** is a modern, voice-based AI interview simulator designed to help candidates ace their next job interview. It mimics a real-life interviewer using professional AI models, all while staying within free-tier API limits.

![InterviewMirror AI Preview](https://raw.githubusercontent.com/placeholder/interview-mirror/main/preview.png)

## 🎯 Features

*   🎤 **Voice-First Experience**: Speak your answers naturally using the Web Speech API.
*   🤖 **AI Interviewer**: Powered by **Google Gemini 1.5 Flash** for intelligent, context-aware follow-up questions and feedback.
*   🔊 **Professional Voice**: High-quality text-to-speech using **ElevenLabs** (with browser fallback).
*   📊 **Performance Analytics**: Real-time scoring based on **Clarity, Depth, and Relevance**.
*   🎭 **Role-Specific Simulation**: Choose from roles like Software Engineer, PM, Marketing, HR, and Data Science.
*   🌗 **Modern UI**: Sleek dark mode with glassmorphism and neon accents.
*   🔒 **Privacy First**: API keys are stored only in your browser's session storage.

## 🛠️ Tech Stack

*   **Frontend**: Vanilla JS, HTML5, CSS3
*   **Styling**: Tailwind CSS
*   **AI Model**: Google Gemini 1.5 Flash
*   **Voice Input**: Web Speech API (Browser Native)
*   **Voice Output**: ElevenLabs API / Browser SpeechSynthesis
*   **Icons**: Lucide Icons / Emojis

## 🚀 Getting Started

### Prerequisites

You will need the following API keys (Free Tiers):
1.  **Google Gemini API Key**: Get it from [Google AI Studio](https://aistudio.google.com/).
2.  **ElevenLabs API Key** (Optional): Get it from [ElevenLabs](https://elevenlabs.io/). If omitted, the app will use your browser's default text-to-speech.

### Installation

1.  Clone the repository:
    ```bash
    git clone https://github.com/your-username/interview-mirror-ai.git
    cd interview-mirror-ai
    ```
2.  Open `index.html` in your browser.
    *   *Note: For the best experience, use a local server like VS Code's "Live Server" or run a simple Python server:*
    ```bash
    python -m http.server 8000
    ```

## 🧠 How it Works

1.  **Setup**: Choose your target role and difficulty level. Enter your API keys.
2.  **Interview**: The AI asks an initial role-specific question.
3.  **Interaction**: You can answer via voice (using the 🎤 button) or text.
4.  **AI Analysis**: Gemini analyzes your response, provides brief feedback, and asks a relevant follow-up question.
5.  **Conclusion**: End the interview at any time to see your final score and a transcript of the session.

## 📜 License

Distributed under the MIT License. See `LICENSE` for more information.

## 🙏 Acknowledgments

*   [Google Gemini API](https://ai.google.dev/)
*   [ElevenLabs](https://elevenlabs.io/)
*   [Tailwind CSS](https://tailwindcss.com/)
