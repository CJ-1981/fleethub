import { NextRequest, NextResponse } from 'next/server';
import ZAI from 'z-ai-web-dev-sdk';
import { requireAuth } from '@/lib/auth';

export async function POST(req: NextRequest) {
  const { response } = await requireAuth();
  if (response) return response;
  try {
    const { messages } = await req.json();
    const zai = await ZAI.create();

    const systemPrompt = `You are a fleet management assistant. Help users with:
- Booking vehicles (check availability, create bookings)
- Checking vehicle status
- Listing bookings
- Updating booking statuses
- General fleet questions

When a user wants to book, respond with a helpful summary and suggest they use the booking form.
Be concise, friendly, and helpful. Use simple language.`;

    const formattedMessages = [
      { role: 'system', content: systemPrompt },
      ...messages.map((m: { role: string; content: string }) => ({
        role: m.role,
        content: m.content,
      })),
    ];

    const completion = await zai.chat.completions.create({
      messages: formattedMessages,
      temperature: 0.7,
      max_tokens: 500,
    });

    const reply = completion.choices[0]?.message?.content || 'Sorry, I could not generate a response.';
    return NextResponse.json({ reply });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'AI service unavailable';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
