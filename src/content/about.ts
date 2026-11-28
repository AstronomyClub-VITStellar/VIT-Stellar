// All the words and pictures used by About.tsx. Edit them here.

export const About = {
  // ---- pictures
  images: {
    // catalogue pictures are looked up under this address
    base: "/assets/stellar-roll/",
    // the clip the phone "records" after ABOUT VIT (put the mp4 in /public)
    video: "/assets/gallery/Aerovate 2.0.mp4",

    // the main photo: the first film screen, and the fallback wherever a picture is left empty
    hero: "/assets/events/Rovaris.webp",

    // extra event photos used automatically after the hero photo
    events: ["/assets/gallery/stellar-8.webp", "/assets/gallery/stellar-9.webp"],

    // the print the scroll dives into (leave "" to use the hero photo)
    target: "/assets/events/Rovaris.webp",

    // the 12 prints lying on the table, in order: top row left to right, then the rest.
    // Give each its own picture. Leave one as "" to use an event photo instead.
    prints: [
      "/assets/events/Celestial Dive 5.0.webp",
      "/assets/events/Aerovate 2.0.webp",
      "/assets/events/Aerovate.webp",
      "/assets/gallery/stellar-7.webp",
      "/assets/events/Cosmic Walk 4.0.webp",
      "/assets/gallery/stellar-9.webp",
      "/assets/gallery/stellar-1.webp",
      "/assets/gallery/stellar-2.webp",
      "/assets/gallery/stellar-3.webp",
      "/assets/gallery/stellar-4.webp",
      "/assets/gallery/stellar-5.webp",
      "/assets/gallery/stellar-6.webp",
    ],
  },

  // ---- opening screen
  opening: {
    headline: ["LOOK UP.", "THINK BEYOND."],
    headlineAria: "Look up. Think beyond.",
  },

  // ---- the phone's camera screen
  camera: {
    brand: "VIT Stellar",
    brandChip: "▦ VIT Stellar",
    shotChips: ["✦ Look up", "Think beyond"],
  },

  // ---- the screens the phone flips through
  // photo: leave empty to use the site's event photos automatically, or give a path / address
  films: [
    {
      caption: ["ABOUT", "US"],
      title: "ABOUT",
      subtitle: "VIT STELLAR",
      photo: "",
      alt: "VIT Stellar members at an event",
      paragraphs: [
        "As the official Astronomy Club at VIT Vellore, VIT Stellar has been igniting curiosity and exploring the wonders of the cosmos since 2020. From hands-on workshops and informative sessions to star parties, we turn a shared passion for space into accessible, real-world discovery.",
        "We don’t just observe the night sky - we ask questions, explore with purpose, and learn together. With a culture built on wonder and scientific inquiry, we’re here to inspire stargazers, connect enthusiasts, and grow as a community - because the universe, at its best, brings people together.",
      ],
    },
    {
      caption: ["ABOUT", "VIT"],
      title: "ABOUT VIT",
      subtitle: "",
      photo: "/assets/logos/vit.jpg",
      alt: "Our mission",
      paragraphs: [
        "Founded in 1984, VIT Vellore is one of India’s top engineering institutions, renowned for academic excellence, global outlook, and a strong emphasis on research and innovation. With students from across India and around the world, VIT offers a diverse and inclusive learning environment.",
        "The university provides world-class infrastructure, experienced faculty, and a wide range of industry-connected programs designed to prepare students for professional success. From pioneering research to impactful engineering projects, VIT empowers students to make meaningful contributions across every field.",
      ],
    },
    {
      // the clip screen: no heading or paragraphs
      caption: ["THINK", "BEYOND"],
      title: "",
      subtitle: "",
      photo: "",
      alt: "VIT Stellar members",
      paragraphs: [] as string[],
    },
  ],

  // ---- testimonial screen
  testimonials: {
    title: "Testimonials",
    aria: "Testimonials",
    previousAria: "Previous testimonial",
    nextAria: "Next testimonial",
    items: [
      {
        name: "Kritik Kumar",
        role: "Co Founder and Chair [2020  Tenure]",
        quote: "I founded VIT-Stellar, with a simple belief that the universe has a way of bringing people together who are curious enough to look beyond themselves. Laying VIT-Stellar foundation became my first leadership journey. It taught me how to rally people around a shared vision, build trust, create culture, and lead with influence rather than authority. More importantly, it showed me that leadership is about enabling others to grow. My professional journey reinforced these lessons. Leading diverse teams in high-pressure environments sharpened my ability to understand people, adapt to different temperaments, and drive outcomes by influencing without authority, a principle that continues to define my leadership style. Even today, whenever I look up at Orion, I’m reminded that individual stars become meaningful only when connected.",
        photo: "/assets/testimonials/Kritik Kumar.webp",
      },
      {
        name: "Aniket Rai",
        role: "Chairperson [2024 Tenure]",
        quote: "Stellar has been much more than just a club—it became my second home. It shaped me into a better leader, helped me grow personally and professionally, and gave me friendships and memories I’ll cherish for life. Forever grateful to be a Stellar family.❤️",
        photo: "/assets/testimonials/Aniket Rai.webp",
      },
      {
        name: "Vishwajith Prabhakar",
        role: "Secretary [2024 Tenure]",
        quote: "This club which I hold very close to my heart has given me countless memories, experiences and friends. I grew as a person who was not shy to speak up anymore and could lead a team with compassion. This is more than a club to me, it's my chosen family :)",
        photo: "/assets/testimonials/Vishwajith Prabhakar.webp",
      },
      {
        name: "Devangi Arora",
        role: "Vice Chairperson [2024 Tenure]",
        quote: "Stellar feels like one of those places that quietly changes you without you even realizing it. It gave me confidence when I didn’t have much, taught me to trust my decisions, reminded me that it’s okay to make mistakes, and helped me grow into someone people could rely on. Because of this family, speaking in front of crowds, meeting new people, and taking on challenges doesn’t scare me anymore. I’ll always be grateful to Stellar not just for everything it taught me, but for the person it helped me become.",
        photo: "/assets/testimonials/Devangi Arora.webp",
      },
      {
        name: "Subhra Dey",
        role: "Chairperson [2025 Tenure]",
        quote: "Stellar has been a huge part of my journey at VIT. I joined because of my interest in astronomy, but over time it became much more than just a club. It gave me opportunities to take up responsibilities, work with some amazing people, organize events, and learn things that classrooms never really teach.",
        photo: "/assets/testimonials/Subhra Dey.webp",
      },
      {
        name: "Abishek R",
        role: "Technical Head [2025 Tenure]",
        quote: "VIT Stellar was the foundation of my leadership and research journey. As Technical Head, I built a passionate team, led an ISRO-published research project, organized astronomy activities, and developed lifelong friendships while mentoring future leaders to continue the club's legacy.",
        photo: "/assets/testimonials/Abishek R.webp",
      },
    ],
  },
};

export default About;