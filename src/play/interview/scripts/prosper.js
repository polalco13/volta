export default {
  company: 'prosper', name: 'Prosper', color: '#db3514', room: 'glass', officeFromMap: true, gift: 'mug',
  role: { title: 'AI Engineer', team: 'Engineering, Barcelona', url: 'https://jobs.ashbyhq.com/prosper-ai/29fbeb7b-5673-498f-8333-02a7e0ce61d1', seen: '2026-12-29' },
  people: {
    a: { name: 'Berta Casals', title: 'Leads the voice team', invented: true, voice: { gender: 'f', age: 36, accent: 'Catalan', mood: 'quick, warm, trying not to laugh' } },
    b: { name: 'Quim Vidal', title: 'AI Engineer', invented: true, voice: { gender: 'm', age: 29, accent: 'Catalan', mood: 'dry, proud of his impressions' } },
  },
  receptionist: { gender: 'f', name: 'Laia' },
  posters: ['Was that a yes?', 'Let them finish', 'Beware of no. 114'], boardTitle: 'The cat said yes',
  goals: [{ text: 'Listen to the whole call', flag: 'heard' }, { text: 'Find the line that matters', flag: 'found' }, { text: 'Let it out one clinic at a time', flag: 'pilot' }],
  hints: [
    { id: 'voice', where: 'desk', text: 'Laia leans over. “Quim plays all our test callers himself. Ask him to do Ruth. It’s his best work.”' },
    { id: 'sure', where: 'demo', text: 'The demo has a dial called “How sure is sure?”. Somebody has left it at 40%.' },
    { id: 'parrot', where: 'poster', text: 'A wall of 200 made-up callers. Number 114 is a parrot. Nobody has got past number 114.' },
  ],
  start: 'hello', pass: { total: 58, floor: 35 },
  nodes: {
    hello: { who: 'a', say: 'Welcome to Prosper. Our AI agents answer the phone for clinics in the United States. Before one meets a real patient, we try to break it. Today we managed.', do: 'stand shake', shot: 'wide', then: 'brief' },
    brief: { who: 'a', say: 'Quim was playing Ruth, 71, who wants to move an appointment. She went to find her glasses. While she was away, the agent gave an appointment to her cat. Where do you start?', do: 'sit lean', shot: 'two', options: [
      { text: 'Play me the call. All of it, cat included.', tone: 'honest', sets: 'heard', add: { craft: 5, fit: 5 }, then: 'tape' },
      { text: 'Block all calls from cats.', tone: 'funny', add: { fit: 3, craft: -4 }, then: 'block' },
      { text: 'We need a bigger AI. That always fixes it.', tone: 'bluff', add: { craft: -6, nerve: 2 }, then: 'block' },
      { text: 'Quim, do Ruth. I’ll be the agent.', tone: 'bold', secret: 'voice', sets: ['heard', 'acted'], add: { fit: 8, nerve: 7 }, then: 'tape' }] },
    block: { who: 'b', say: 'The cat did nothing wrong. It’s our side of the call I’m worried about. Here, listen.', do: 'phone', shot: 'them', then: 'tape' },
    tape: { who: 'b', says: [{ needs: 'acted', say: '“One moment, dear, my glasses. Miau.” There! You waited. You didn’t book the cat. Our agent did: “Perfect! Tuesday at nine.”' }], say: '“One moment, dear, my glasses.” Slippers. A drawer. Then, very clearly, “Miau.” And our agent, delighted: “Perfect! Tuesday at nine.”', do: 'phone', shot: 'close', then: 'trace' },
    trace: { who: 'b', say: 'Anybody can mishear a cat. But one of these lines must never happen again. Which one?', do: 'point', shot: 'screen', task: {
      kind: 'spot', ask: 'Pick the line we can’t allow.', lines: ['Agent   “Is Tuesday at nine all right?”', 'Ruth    “One moment, dear, my glasses”', 'Cat     “Miau”', 'Agent   heard “yeah”, 41% sure', 'Agent   booked Tuesday at nine'], right: 4, near: [3],
      good: { sets: 'found', add: { craft: 10, nerve: 3 }, then: 'found' }, ok: { add: { craft: 3 }, then: 'missed' }, bad: { add: { craft: -4 }, then: 'missed' } } },
    found: { who: 'b', say: 'Exactly. Hearing “yeah” in a miaow is an honest mistake. Booking on a 41% maybe is a bad habit.', do: 'nod', shot: 'them', then: 'design' },
    missed: { who: 'b', say: 'Look at the last two. It was 41% sure. So more likely wrong than right, and it booked anyway. That’s the line.', do: 'point', shot: 'two', then: 'design' },
    design: { who: 'a', say: 'So the agent thinks it heard a yes, but it isn’t sure. What should it do?', do: 'write', shot: 'board', options: [
      { text: 'Ask, nicely: “Sorry, was that a yes?”', tone: 'honest', add: { craft: 6, fit: 5 }, then: 'dial' },
      { text: 'Ask the cat for its date of birth.', tone: 'funny', add: { fit: 4, craft: -4 }, then: 'dial' },
      { text: 'Pass every call to a person, just in case.', tone: 'safe', add: { nerve: -5, craft: -2 }, then: 'dial' },
      { text: 'Ask again, and turn up that dial. Who left it at 40?', tone: 'bold', secret: 'sure', sets: 'caught', add: { craft: 7, nerve: 6 }, then: 'dial' }] },
    dial: { who: 'b', says: [{ needs: 'caught', say: 'It was me. I was hungry. You set it, then. How sure must the agent be before it books without asking again?' }], say: 'There’s a dial for that. Somebody left it at 40. Fine, it was me. How sure must the agent be before it books without asking again?', do: 'laugh', shot: 'over', task: {
      kind: 'slider', ask: 'How sure is sure?', min: 0, max: 100, step: 5, start: 40, unit: ' %', best: [85, 95], fair: [70, 95],
      faces: [{ to: 20, do: 'laugh', say: 'The plant in the corner now has an appointment.' }, { to: 45, do: 'frown', say: 'Somewhere, a cat puts on its coat.' }, { to: 80, do: 'think', say: 'Berta tilts her head. Nearly.' }, { to: 95, do: 'nod', say: 'Quim stops looking at the cat.' }, { to: 100, do: 'frown', say: '“Are you sure?” asks Berta. “Are you sure you’re sure?”' }],
      good: { add: { craft: 7, nerve: 3 }, then: 'steady' }, ok: { add: { craft: 2 }, then: 'steady' }, bad: { add: { craft: -4 }, then: 'wobble' } } },
    steady: { who: 'b', say: 'A cat won’t get past that. A grandmother with a cold will.', do: 'nod', shot: 'them', then: 'back' },
    wobble: { who: 'b', say: 'Too low and it books the furniture. At 100 it asks everybody everything twice. Let’s say about 90.', do: 'write', shot: 'two', then: 'back' },
    back: { who: 'a', say: 'Quick, Ruth is back! “Found them! It says the fourteenth!” But the agent is in the middle of a sentence. What does it do?', do: 'phone', shot: 'over', seconds: 20, late: 'silence', options: [
      { text: 'Stops talking and listens. She’s the one with the letter.', tone: 'honest', add: { fit: 6, craft: 4 }, then: 'zoo' },
      { text: 'Finishes the sentence. It was a very good sentence.', tone: 'funny', add: { fit: 1, craft: -4 }, then: 'zoo' },
      { text: 'Starts again from “Welcome to the clinic”.', tone: 'safe', add: { craft: -4, fit: -4 }, then: 'zoo' }] },
    silence: { who: 'b', say: 'You said nothing. To be fair, that’s better than our agent.', do: 'laugh', shot: 'them', then: 'zoo' },
    zoo: { who: 'a', say: 'Good. It can cope with this cat. How do you know it can cope with everybody else’s?', do: 'think', shot: 'them', options: [
      { text: 'Try dogs, kettles, buses and a toddler. Then real voices.', tone: 'honest', sets: 'zoo', add: { craft: 6, nerve: 4 }, then: 'result' },
      { text: 'It worked twice on my laptop.', tone: 'bluff', add: { craft: -5, nerve: -2 }, then: 'result' },
      { text: 'Bring me number 114.', tone: 'bold', secret: 'parrot', sets: 'parrot', add: { nerve: 8, craft: 6 }, then: 'result' }] },
    result: { who: 'b', says: [
      { needs: 'parrot', say: 'The parrot said yes eleven times. The agent asked, very politely, if there was anybody else at home. I may cry.' },
      { needs: 'zoo', say: 'Dog, fine. Kettle, fine. The toddler asked for a dinosaur and got a person instead. That’s the right answer.' }], say: 'I’ve just tried it with a parrot. The parrot now has three appointments.', do: 'laugh', shot: 'them', then: 'ship' },
    ship: { who: 'a', say: 'We’ve fixed the rest, and it passes everything. It’s Friday, twenty to six. Every clinic would love to have it on Monday. Well?', do: 'coffee', shot: 'over', options: [
      { text: 'One clinic on Monday. I’ll listen in, and I can switch it back.', tone: 'honest', sets: 'pilot', add: { nerve: 6, fit: 5 }, then: 'ask' },
      { text: 'All of them, now! And then I turn my phone off.', tone: 'bluff', add: { nerve: -2, fit: -6 }, then: 'ask' },
      { text: 'One on Monday. If it’s a good day, five on Tuesday.', tone: 'bold', sets: 'pilot', add: { nerve: 7, craft: 4 }, then: 'ask' },
      { text: 'Let’s have a meeting about it. In March.', tone: 'safe', add: { nerve: -6, fit: 1 }, then: 'ask' }] },
    ask: { who: 'a', say: 'Your turn. Ask us anything.', do: 'lean', shot: 'two', options: [
      { text: 'What does the agent do when it doesn’t know?', tone: 'honest', add: { fit: 5, craft: 4 }, then: 'know' },
      { text: 'What’s the strangest call you’ve ever rehearsed?', tone: 'funny', add: { fit: 5 }, then: 'strange' },
      { text: 'What would you let me break in my first week?', tone: 'bold', add: { nerve: 6, craft: 2 }, then: 'break' }] },
    know: { who: 'a', say: 'It says so, and finds a person. That took us longer to build than all the clever parts.', do: 'nod', shot: 'them', then: 'end' },
    strange: { who: 'b', say: 'Me, ordering a pizza from a heart clinic. The agent gave me the opening hours and wished me well. I felt judged.', do: 'laugh', shot: 'them', then: 'end' },
    break: { who: 'b', say: 'Anything in the rehearsal room. That’s what it’s for. The coffee machine is live, though. Don’t touch the coffee machine.', do: 'coffee', shot: 'them', then: 'end' },
    legend: { who: 'b', say: '“Hire this one, dear. And tell them to wear a scarf.” Sorry. That was Ruth. She’s never said that about anybody.', do: 'laugh', shot: 'close', then: 'hired' },
    hired: { who: 'a', says: [{ needs: ['heard', 'found', 'pilot'], say: 'You listened first, you found the right line, and you didn’t rush it. That’s the whole job. Come and work with us.' }], say: 'You’re in. You make good decisions and you kept a straight face about the cat. We couldn’t.', do: 'laugh stand shake', shot: 'two', then: 'mug' },
    mug: { who: 'b', says: [{ needs: 'parrot', say: 'Here’s your mug. The parrot has asked for you by name.' }], say: 'Here’s your mug. The cat’s called Dijous, by the way. That’s Thursday. No wonder Tuesday didn’t suit.', do: 'shake', shot: 'close' },
    craft: { who: 'b', say: 'Not yet. Follow the call line by line. The cat is never the answer.', do: 'think', shot: 'them' },
    fit: { who: 'a', say: 'Not this time. There’s a Ruth at the other end of every call. Start with her, then the computer.', do: 'lean', shot: 'them' },
    nerve: { who: 'a', say: 'Not yet. Pick something small, let it out, and stay to hear how it goes. We’ll be here. So will the cat.', do: 'nod', shot: 'them' },
  },
  ends: { hired: [{ needs: ['acted', 'parrot', 'pilot'], then: 'legend' }, { then: 'hired' }], failed: [
    { low: 'craft', then: 'craft', why: 'Ask what happened just before things went wrong.' },
    { low: 'fit', then: 'fit', why: 'Listen to the caller before you touch the computer.' },
    { low: 'nerve', then: 'nerve', why: 'Make one small decision and stand by it.' }] },
  dream: { start: 'mix', pass: { total: 62 }, nodes: {
    mix: { who: 'b', say: 'Warm-up. Ruth’s neighbour rings. “Hola, I need una cita, but not el lunes.” Two languages, one sentence. What does the agent do?', do: 'stand phone', shot: 'them', options: [
      { text: 'Goes along with him, and never offers Monday.', tone: 'honest', add: { craft: 6, fit: 6 }, then: 'drill' },
      { text: 'Asks him to pick a language and start again.', tone: 'safe', add: { fit: -6, craft: -2 }, then: 'drill' },
      { text: 'Answers in Latin. Fair to everybody.', tone: 'funny', add: { fit: 3, craft: -5 }, then: 'drill' }] },
    drill: { who: 'a', say: 'And a fire drill. We’ve just switched off the agent’s voice, on purpose. Nine pretend clinics are waiting. First move?', do: 'point', shot: 'two', seconds: 20, late: 'hello', options: [
      { text: 'Switch to the spare voice, tell the clinics, then find out why.', tone: 'honest', add: { craft: 5, nerve: 6 }, then: 'hello' },
      { text: 'Find out why first. No need to worry anybody.', tone: 'safe', add: { fit: -5, nerve: -4 }, then: 'hello' },
      { text: 'Quim, how long can you do Ruth for?', tone: 'funny', add: { fit: 5, nerve: 2, craft: -4 }, then: 'hello' }] },
  } },
};
