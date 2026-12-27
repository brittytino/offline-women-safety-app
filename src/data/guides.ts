/**
 * Offline support guides. Medical windows follow WHO guidance; legal points are for India
 * (BNS, BNSS, POSH Act, POCSO, PWDVA, IT Rules as amended in 2026) and are marked `india`.
 */
export interface Section { title: string; india?: boolean; points: string[] }
export interface Guide { id: string; title: string; when: string; urgent?: boolean; sections: Section[] }

export const guides: Guide[] = [
  {
    id: "assault", title: "After rape or sexual assault", when: "It just happened, or happened recently", urgent: true,
    sections: [
      { title: "Right now", points: [
        "It was not your fault. Nothing you wore, said, drank or did makes it your fault.",
        "Get somewhere you feel safe. Call someone you trust, or use SOS here.",
        "You decide what happens next. You can get medical care even if you don't want to go to the police.",
      ] },
      { title: "Medical care: the time limits", points: [
        "HIV prevention medicine (PEP) must start within 72 hours. Sooner works better.",
        "Emergency contraception works up to 120 hours (5 days) after. Sooner works better.",
        "Ask about treatment for other infections, a hepatitis B vaccine, and any injury or pain.",
        "If more time has passed, still go. Care helps at any point.",
      ] },
      { title: "Keeping evidence, if you can", points: [
        "If possible, wait to bathe, wash, brush your teeth or change until you've been examined. If you already have, evidence may still be there.",
        "Put the clothes you wore in a paper bag, not plastic.",
        "Keep messages, call logs and photos. Take screenshots before you block anyone.",
        "Write down what you remember, in any order. The Vault here is encrypted.",
      ] },
      { title: "Your rights", india: true, points: [
        "Every hospital, government or private, must give first aid and treatment free and at once. (BNSS s.397)",
        "The examination needs your consent, and you can refuse any part of it. The 'two-finger test' is banned.",
        "Any police station must register your complaint, wherever it happened. This is called a Zero FIR. (BNSS s.173)",
        "You get a free copy of the FIR. A woman officer must record it.",
        "Publishing your name or anything that identifies you is a crime. (BNS s.72)",
        "You are entitled to free legal aid. Call 15100.",
      ] },
    ],
  },
  {
    id: "home", title: "Violence at home", when: "A partner or family member hurts, threatens or controls you",
    sections: [
      { title: "What counts", points: [
        "Hitting is not the only kind. Forced sex, threats, taking your money or phone, and cutting you off from people are abuse too.",
      ] },
      { title: "During an attack", points: [
        "Move away from the kitchen, bathroom and anywhere with weapons. Stay near an exit.",
        "If you can't escape, make yourself small: curl up, protect your head and neck.",
        "Agree a code word with a neighbour or friend that means 'call the police'.",
      ] },
      { title: "Plan to leave, quietly", points: [
        "Leaving can be the most dangerous time. Plan it with a helpline or someone you trust.",
        "Keep a bag somewhere safe: ID, bank papers, medicines, keys, some cash, children's documents.",
        "Assume your phone may be checked. Turn on the disguise in Settings here, and hide this app's notifications.",
        "Check whether your location is shared through Google, Apple or family apps.",
      ] },
      { title: "Your rights", india: true, points: [
        "The Domestic Violence Act 2005 covers wives, live-in partners, daughters, mothers and sisters.",
        "A magistrate can order protection, money and your right to stay in the shared home, even if you don't own it.",
        "One Stop Centres give shelter, medical, police and legal help in one place. Call 181 to find the nearest.",
      ] },
    ],
  },
  {
    id: "online", title: "Leaked images and blackmail", when: "Someone shares, fakes or threatens to share private pictures",
    sections: [
      { title: "First", points: [
        "Don't pay and don't send more. Paying usually leads to more demands.",
        "Screenshot everything first: messages, usernames, links, dates, payment requests. Then block.",
        "AI-made fake images count too. You can report them the same way.",
      ] },
      { title: "Get it taken down", points: [
        "Report it inside the app or site as non-consensual intimate imagery.",
        "If you are 18 or over, StopNCII.org makes a fingerprint of the picture so partner platforms can block it. The picture never leaves your phone.",
        "If you were under 18 in the picture, use TakeItDown.ncmec.org. It is free and anonymous.",
      ] },
      { title: "Your rights", india: true, points: [
        "Under the 2026 IT Rules, platforms must act on intimate-image complaints within 2 hours.",
        "Call 1930 or report at cybercrime.gov.in. You can report anonymously under 'women/child related crime'.",
        "Capturing or sharing private images without consent is a crime. (BNS s.77, IT Act s.66E and 67A)",
      ] },
    ],
  },
  {
    id: "stalking", title: "Stalking", when: "Someone keeps following, watching or contacting you",
    sections: [
      { title: "Do", points: [
        "Tell them once, in writing, to stop. After that, don't reply at all.",
        "Log each time in the Vault: date, time, place, what happened. A pattern is strong evidence.",
        "Tell people around you: family, a colleague, building security. Share a photo of the person.",
        "Change your routes and times. Use a check-in timer when you travel.",
      ] },
      { title: "If you're being followed now", points: [
        "Don't go home. Walk to a shop, petrol station, police station or any busy, lit place.",
        "Call someone and say loudly where you are.",
        "On a bus or train, sit near the driver or guard, and don't get off alone at a quiet stop.",
      ] },
      { title: "Check your devices", points: [
        "Look for unknown trackers in your bag or vehicle. Android: Settings > Safety & emergency > Unknown tracker alerts.",
        "Change passwords from a device they've never touched, and sign out other sessions.",
      ] },
      { title: "Your rights", india: true, points: [
        "Following, repeated contact after you've said no, and monitoring you online are crimes. (BNS s.78)",
      ] },
    ],
  },
  {
    id: "work", title: "Harassment at work or college", when: "Comments, touching, messages or pressure from someone there",
    sections: [
      { title: "What counts", points: [
        "Unwanted touching, asking for sexual favours, sexual comments or jokes, showing pornography, or any other unwelcome sexual behaviour.",
        "It counts on work trips, in office transport, at events, on calls and over chat.",
      ] },
      { title: "Do", points: [
        "Write down each incident with date, place and who saw it. Keep a copy outside work devices.",
        "Save emails and chats before you lose access.",
      ] },
      { title: "Your rights", india: true, points: [
        "Complain in writing to the Internal Committee within 3 months of the last incident. They can extend this by 3 more.",
        "With fewer than 10 workers, or if it's your employer, go to the district's Local Committee.",
        "You can also file on SHe-Box (shebox.wcd.gov.in).",
        "It covers interns, contract staff, domestic workers and students. You can ask for leave or a transfer while it's looked into.",
        "You can go to the police as well. One doesn't replace the other. (BNS s.75)",
      ] },
    ],
  },
  {
    id: "child", title: "If you're under 18, or a child tells you", when: "Someone touched, showed or asked for something wrong",
    sections: [
      { title: "If it happened to you", points: [
        "You are not in trouble, and it is not your fault, even if you were told to keep it secret.",
        "Tell an adult you trust. If they don't believe you, tell another one. Keep telling.",
        "It counts even if the person is family, a teacher, or someone your age.",
      ] },
      { title: "If a child tells you", points: [
        "Stay calm. Say: 'I believe you. You did nothing wrong. I'm glad you told me.'",
        "Listen. Don't press for details or make them repeat it.",
        "Don't confront the person. Keep the child away from them.",
      ] },
      { title: "Your rights", india: true, points: [
        "The POCSO Act protects everyone under 18, of any gender. Adults who know must report it.",
        "A child's statement is taken at home or somewhere they choose, by an officer not in uniform.",
        "Call 1098, any time, free.",
      ] },
    ],
  },
  {
    id: "drink", title: "Drugged or too drunk", when: "You or a friend suddenly feel wrong", urgent: true,
    sections: [
      { title: "Act now", points: [
        "Suddenly dizzy, confused, sleepy or sick after a drink? Tell a friend or staff straight away and don't leave with someone you just met.",
        "Stay with a friend who's affected. If they pass out, lay them on their side and call an ambulance.",
        "Slow or uneven breathing, blue lips, or can't be woken: that's an emergency.",
      ] },
      { title: "Afterwards", points: [
        "Ask a hospital for a urine and blood test soon. Some drugs leave the body within 12 hours.",
        "Being drunk or drugged means you could not consent. It is still assault.",
      ] },
    ],
  },
  {
    id: "mind", title: "Coping afterwards", when: "Days, months or years later",
    sections: [
      { title: "What you may feel", points: [
        "Numb, angry, ashamed, jumpy, or nothing at all. Freezing during an attack is an automatic body response, not consent.",
        "Nightmares and flashbacks are common and usually ease with time and support.",
      ] },
      { title: "When it hits", points: [
        "Name 5 things you can see, 4 you can touch, 3 you can hear, 2 you can smell, 1 you can taste.",
        "Breathe in for 4, hold for 4, out for 6. Repeat until your shoulders drop.",
        "If you think about ending your life, call a crisis line or emergency number now. You deserve help today.",
      ] },
      { title: "If a friend tells you", points: [
        "Believe them. Ask 'What would help?' and let them choose. Don't ask why they didn't fight or leave.",
      ] },
    ],
  },
];
