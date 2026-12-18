import { useRef, useState } from "react";

// Minimal typing for the Web Speech API (Chrome and Edge ship it as webkitSpeechRecognition).
type Recognition = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  start: () => void;
  stop: () => void;
  onresult: (event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
  onerror: (event: { error: string }) => void;
  onend: () => void;
};
type RecognitionConstructor = new () => Recognition;

const RecognitionImpl: RecognitionConstructor | undefined =
  (window as unknown as { SpeechRecognition?: RecognitionConstructor; webkitSpeechRecognition?: RecognitionConstructor }).SpeechRecognition ??
  (window as unknown as { webkitSpeechRecognition?: RecognitionConstructor }).webkitSpeechRecognition;

export const VOICE_SUPPORTED = RecognitionImpl !== undefined;

// Hold to talk: recording runs while the button is pressed; on release the transcript is sent.
export function useHoldToTalk(onTranscript: (text: string) => void) {
  const recognition = useRef<Recognition | null>(null);
  const transcriptRef = useRef("");
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [error, setError] = useState<string | null>(null);

  const start = () => {
    if (!RecognitionImpl) {
      setError("Voice input needs Chrome or Edge.");
      return;
    }
    const r = new RecognitionImpl();
    r.lang = "en-US";
    r.interimResults = true;
    r.continuous = true;
    r.onresult = (event) => {
      const text = Array.from(event.results)
        .map((result) => result[0].transcript)
        .join("");
      transcriptRef.current = text;
      setTranscript(text);
    };
    r.onerror = (event) => setError(event.error === "not-allowed" ? "Microphone access was blocked." : `Voice input failed: ${event.error}`);
    r.onend = () => {
      setListening(false);
      const text = transcriptRef.current.trim();
      transcriptRef.current = "";
      setTranscript("");
      if (text) onTranscript(text);
    };
    transcriptRef.current = "";
    setError(null);
    setListening(true);
    recognition.current = r;
    r.start();
  };

  const stop = () => recognition.current?.stop();

  return { listening, transcript, error, start, stop };
}
