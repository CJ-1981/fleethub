'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { useFleetStore } from '@/lib/store';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Mic, MicOff, Send, Bot, User, Trash2, Volume2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { v4 as uuidv4 } from 'uuid';
import { useToast } from '@/hooks/use-toast';

export default function AIAssistant() {
  const { chatMessages, addChatMessage, clearChat, isChatLoading, setIsChatLoading, isListening, setIsListening } =
    useFleetStore();
  const { toast } = useToast();

  const [input, setInput] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<SpeechRecognition | null>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [chatMessages]);

  // Initialize Web Speech API
  const initSpeechRecognition = useCallback(() => {
    if (typeof window !== 'undefined') {
      const SpeechRecognition = (window as unknown as { SpeechRecognition?: typeof window.SpeechRecognition; webkitSpeechRecognition?: typeof window.SpeechRecognition }).SpeechRecognition || (window as unknown as { webkitSpeechRecognition?: typeof window.SpeechRecognition }).webkitSpeechRecognition;
      if (SpeechRecognition) {
        const recognition = new SpeechRecognition();
        recognition.continuous = false;
        recognition.interimResults = false;
        recognition.lang = 'en-US';

        recognition.onresult = (event: SpeechRecognitionEvent) => {
          const transcript = event.results[0][0].transcript;
          setInput(transcript);
          setIsListening(false);
        };

        recognition.onerror = () => {
          setIsListening(false);
          toast({ title: 'Voice Error', description: 'Could not recognize speech. Try again.', variant: 'destructive' });
        };

        recognition.onend = () => {
          setIsListening(false);
        };

        recognitionRef.current = recognition;
      }
    }
  }, [setIsListening, toast]);

  const toggleListening = useCallback(() => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
    } else {
      if (!recognitionRef.current) {
        initSpeechRecognition();
      }
      if (recognitionRef.current) {
        try {
          recognitionRef.current.start();
          setIsListening(true);
        } catch {
          toast({ title: 'Mic Error', description: 'Could not access microphone.', variant: 'destructive' });
        }
      } else {
        toast({
          title: 'Not Supported',
          description: 'Speech recognition is not supported in this browser. Try Chrome.',
          variant: 'destructive',
        });
      }
    }
  }, [isListening, initSpeechRecognition, setIsListening, toast]);

  const speak = useCallback((text: string) => {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1;
      utterance.pitch = 1;
      window.speechSynthesis.speak(utterance);
    }
  }, []);

  const handleSend = async (text?: string) => {
    const message = text || input.trim();
    if (!message || isChatLoading) return;

    const userMsg = {
      id: uuidv4(),
      role: 'user' as const,
      content: message,
      timestamp: new Date().toISOString(),
    };
    addChatMessage(userMsg);
    setInput('');
    setIsChatLoading(true);

    try {
      const messagesToSend = [...chatMessages, userMsg]
        .filter((m) => m.role !== 'system')
        .map((m) => ({ role: m.role, content: m.content }));

      const res = await fetch('/api/ai-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: messagesToSend }),
      });

      const data = await res.json();

      if (data.error) {
        throw new Error(data.error);
      }

      const assistantMsg = {
        id: uuidv4(),
        role: 'assistant' as const,
        content: data.reply,
        timestamp: new Date().toISOString(),
      };
      addChatMessage(assistantMsg);
      speak(data.reply);
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : 'Something went wrong';
      addChatMessage({
        id: uuidv4(),
        role: 'assistant',
        content: `Sorry, I encountered an error: ${errorMsg}`,
        timestamp: new Date().toISOString(),
      });
    } finally {
      setIsChatLoading(false);
    }
  };

  return (
    <Card className="border border-[#dddddd] shadow-none flex flex-col h-full max-h-[700px] rounded-[10px]">
      <CardHeader className="pb-3 flex-shrink-0">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-medium text-[#181d26] flex items-center gap-2">
            <div className="h-6 w-6 rounded-full bg-[#181d26] flex items-center justify-center">
              <Bot className="h-3 w-3 text-[#ffffff]" />
            </div>
            AI Assistant
          </CardTitle>
          <div className="flex gap-1">
            <Button variant="ghost" size="icon" className="h-7 w-7 text-[#41454d] hover:text-[#181d26] hover:bg-[#f8fafc]" onClick={() => speak(chatMessages[chatMessages.length - 1]?.content || '')} disabled={!chatMessages.length}>
              <Volume2 className="h-3.5 w-3.5" />
            </Button>
            <Button variant="ghost" size="icon" className="h-7 w-7 text-[#41454d] hover:text-[#181d26] hover:bg-[#f8fafc]" onClick={clearChat} disabled={!chatMessages.length}>
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col flex-1 min-h-0 p-4 pt-0">
        {/* Messages */}
        <ScrollArea className="flex-1 mb-4" ref={scrollRef}>
          <div className="space-y-4 pr-3">
            {chatMessages.length === 0 && (
              <div className="text-center py-16 text-[#41454d]">
                <div className="h-10 w-10 rounded-full bg-[#f8fafc] flex items-center justify-center mx-auto mb-3 border border-[#dddddd]">
                  <Bot className="h-5 w-5 text-[#41454d]" />
                </div>
                <p className="text-sm text-[#333840]">Ask me anything about your fleet!</p>
                <p className="text-xs text-[#41454d] mt-1">Try: &quot;Is any vehicle available tomorrow?&quot;</p>
              </div>
            )}
            {chatMessages.map((msg) => (
              <div
                key={msg.id}
                className={cn(
                  'flex gap-3',
                  msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'
                )}
              >
                <Avatar className={cn(
                  'h-7 w-7 flex-shrink-0',
                  msg.role === 'assistant'
                    ? 'bg-[#181d26]'
                    : 'bg-[#f8fafc] border border-[#dddddd]'
                )}>
                  <AvatarFallback className="text-xs">
                    {msg.role === 'assistant'
                      ? <Bot className="h-3.5 w-3.5 text-[#ffffff]" />
                      : <User className="h-3.5 w-3.5 text-[#41454d]" />
                    }
                  </AvatarFallback>
                </Avatar>
                <div
                  className={cn(
                    'rounded-[10px] px-4 py-3 max-w-[80%] text-sm leading-relaxed',
                    msg.role === 'user'
                      ? 'bg-[#f8fafc] text-[#181d26] border border-[#dddddd]'
                      : 'bg-[#ffffff] text-[#333840] border border-[#dddddd]'
                  )}
                >
                  <p className="whitespace-pre-wrap">{msg.content}</p>
                  <p className="text-[11px] text-[#41454d] mt-2">
                    {new Date(msg.timestamp).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                    {msg.isVoice && ' (voice)'}
                  </p>
                </div>
              </div>
            ))}
            {isChatLoading && (
              <div className="flex gap-3">
                <Avatar className="h-7 w-7 flex-shrink-0 bg-[#181d26]">
                  <AvatarFallback className="text-xs">
                    <Bot className="h-3.5 w-3.5 text-[#ffffff]" />
                  </AvatarFallback>
                </Avatar>
                <div className="bg-[#ffffff] border border-[#dddddd] rounded-[10px] px-4 py-3">
                  <div className="flex gap-1.5">
                    <span className="w-1.5 h-1.5 bg-[#41454d] rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                    <span className="w-1.5 h-1.5 bg-[#41454d] rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                    <span className="w-1.5 h-1.5 bg-[#41454d] rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                </div>
              </div>
            )}
          </div>
        </ScrollArea>

        {/* Input - clean hairline border */}
        <div className="flex gap-2 flex-shrink-0">
          <Textarea
            placeholder="Ask about bookings, availability..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            rows={2}
            className="flex-1 resize-none rounded-[6px] border-[#dddddd] text-sm focus-visible:ring-[#458fff] focus-visible:border-[#458fff]"
          />
          <div className="flex flex-col gap-2">
            <Button
              variant={isListening ? 'destructive' : 'outline'}
              size="icon"
              className={cn(
                'h-9 w-9 rounded-full flex-shrink-0',
                isListening
                  ? 'bg-[#b91c1c] border-[#b91c1c] text-white animate-pulse'
                  : 'border-[#dddddd] text-[#41454d] hover:bg-[#f8fafc] hover:border-[#181d26] hover:text-[#181d26]'
              )}
              onClick={toggleListening}
            >
              {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
            </Button>
            <Button
              size="icon"
              className="h-9 w-9 rounded-full bg-[#181d26] text-white hover:bg-[#0d1218] flex-shrink-0"
              onClick={() => handleSend()}
              disabled={!input.trim() || isChatLoading}
            >
              <Send className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
