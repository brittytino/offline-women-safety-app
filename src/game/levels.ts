import type { Settings } from "@/lib/store";

export interface Question { q: string; a: string[]; right: number; why: string }
export type Level =
  | { id: string; title: string; kind: "quiz"; questions: Question[]; india?: boolean }
  | { id: string; title: string; kind: "do"; text: string; go: string; label: string; done: (s: Settings, pin: boolean) => boolean }
  | { id: string; title: string; kind: "drill" };

/**
 * The training road. Rule for writing questions: ask what helps, never what she
 * "should have done". Harm is always the fault of the person who does it.
 */
export const roads: { name: string; levels: Level[] }[] = [
  {
    name: "Get ready",
    levels: [
      { id: "contacts", title: "Pick your people", kind: "do", text: "Add two people who'd pick up at 2 am.", go: "settings", label: "Add contacts", done: (s) => s.contacts.length >= 2 },
      { id: "drill", title: "SOS drill", kind: "drill" },
      { id: "pin", title: "Lock your vault", kind: "do", text: "Set a PIN, so your records are ready if you ever need them.", go: "vault", label: "Open the vault", done: (_s, pin) => pin },
      { id: "place", title: "Mark a safe place", kind: "do", text: "Save one place you could always go: a friend's house, your hostel, a shop that's open late.", go: "near", label: "Save a place", done: (s) => s.places.some((p) => !p.avoid) },
    ],
  },
  {
    name: "Out and about",
    levels: [
      { id: "cab", title: "The cab ride", kind: "quiz", questions: [
        { q: "Your cab arrives. What do you check before getting in?", a: ["The number plate and driver's photo", "The music", "The colour of the car"], right: 0, why: "Match both with the app. If either is different, cancel and don't get in." },
        { q: "The driver leaves the route. What's a good first move?", a: ["Stay quiet and hope", "Say it aloud, and call someone on speaker", "Turn your phone off"], right: 1, why: "A driver who knows someone is listening has less room to act. SOS is there if it still feels wrong." },
        { q: "What makes a check-in timer useful on a ride?", a: ["It makes the cab faster", "It pays the fare", "It texts your people even if you can't"], right: 2, why: "You don't have to reach your phone. If you don't check in, the text goes by itself." },
      ] },
      { id: "followed", title: "Footsteps behind", kind: "quiz", questions: [
        { q: "You think someone is following you. Where do you head?", a: ["Straight home", "A busy, lit place", "A shortcut"], right: 1, why: "Going home shows them where you live. A shop, petrol station or police station has people and light." },
        { q: "You're in a crowd and need one person to help. What works best?", a: ["\"You in the blue shirt, call 112!\"", "\"Somebody help!\"", "Waiting to be noticed"], right: 0, why: "People freeze when nobody in particular is asked. Pointing at one person breaks that." },
        { q: "You're not sure it's serious. Can you still ask for help?", a: ["Only if something has happened", "Yes. Feeling unsafe is enough", "Only from family"], right: 1, why: "You don't need proof to ask for help. Being wrong costs a little embarrassment, nothing more." },
      ] },
      { id: "party", title: "Look out for a friend", kind: "quiz", questions: [
        { q: "Your friend is suddenly confused after one drink. What first?", a: ["Let her sleep it off alone", "Give her coffee", "Stay with her and get help"], right: 2, why: "It could be a spiked drink. Don't leave her, tell staff, and call an ambulance if she's hard to wake." },
        { q: "She passes out. How should she lie?", a: ["On her side", "Flat on her back", "Sitting up"], right: 0, why: "On her side she won't choke if she's sick. Watch her breathing until help comes." },
        { q: "A friend tells you she was assaulted. What helps most?", a: ["\"Why were you there?\"", "\"I believe you. What do you need?\"", "\"You must go to the police\""], right: 1, why: "Being believed is the start of healing. Let her choose what comes next." },
      ] },
    ],
  },
  {
    name: "Online",
    levels: [
      { id: "leak", title: "The threat message", kind: "quiz", questions: [
        { q: "Someone threatens to post your private photo unless you pay. Do you pay?", a: ["Yes, quickly", "Only half", "No. Paying brings more demands"], right: 2, why: "Blackmailers come back. Save the messages, block them, and report." },
        { q: "What do you do before blocking them?", a: ["Screenshot everything", "Delete the chat", "Send an angry reply"], right: 0, why: "Usernames, links, dates and payment requests are evidence. Deleting loses them." },
        { q: "The photo is fake, made with AI. Can you still report it?", a: ["No, it isn't real", "Yes, the same way", "Only if it's in the news"], right: 1, why: "Faked intimate images are treated as abuse too. StopNCII.org can help block them." },
      ] },
      { id: "digital", title: "Shut the back door", kind: "quiz", questions: [
        { q: "An ex always knows where you are. What do you check first?", a: ["The weather", "Location sharing in your accounts", "Your ringtone"], right: 1, why: "Look at Google Maps, Find My, Snapchat and family apps. If leaving is dangerous, talk to a helpline before switching them off, as they may notice." },
        { q: "Best place to change your passwords from?", a: ["A device they've never touched", "A shared laptop", "Their phone"], right: 0, why: "If they can see your device, they'd see the new passwords too." },
        { q: "Your phone warns of an unknown tracker moving with you. What now?", a: ["Ignore it", "Throw away your phone", "Go somewhere safe, photograph it, tell police"], right: 2, why: "The tracker is evidence, and its serial number can lead to its owner." },
      ] },
    ],
  },
  {
    name: "Your rights",
    levels: [
      { id: "law", title: "At the police station", kind: "quiz", india: true, questions: [
        { q: "It happened in another city. Can your nearest police station take the complaint?", a: ["Yes, as a Zero FIR", "No, go back to that city", "Only on weekdays"], right: 0, why: "Any station must register it and pass it on. BNSS section 173." },
        { q: "A hospital asks for an FIR before treating a survivor. Is that right?", a: ["Yes, always", "No. Treatment is free and immediate", "Only private ones can"], right: 1, why: "Every hospital must give first aid and treatment free, at once. BNSS section 397." },
        { q: "How long do you have to complain about harassment at work?", a: ["7 days", "3 months, and it can be extended", "10 years"], right: 1, why: "3 months from the last incident to the Internal Committee, which may allow 3 more." },
      ] },
      { id: "care", title: "The first 72 hours", kind: "quiz", questions: [
        { q: "HIV prevention medicine after an assault must start within…", a: ["2 weeks", "72 hours", "6 months"], right: 1, why: "The sooner the better, and no later than 72 hours." },
        { q: "How should clothes be kept as evidence?", a: ["In a paper bag", "Washed and folded", "In a plastic bag"], right: 0, why: "Plastic traps moisture and damages evidence. Paper lets it dry." },
        { q: "She froze and didn't fight back. Does that mean she agreed?", a: ["Yes", "Maybe", "No. Freezing is a body's automatic response"], right: 2, why: "Freezing is common, and it isn't a choice. It's never consent." },
      ] },
    ],
  },
];
export const allLevels = roads.flatMap((r) => r.levels);
