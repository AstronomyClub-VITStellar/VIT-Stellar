import { formatDeadlineNotice } from '../lib/dateUtils';

export const Fest = {
  logo: '/assets/fest/riviera2027.svg',
  events: [
    {
      eventTitle: "Galactic Castle",
      org: "Slip, crawl, dodge, win: five runners, one baton, zero chill.",
      eventDesc: "Takeshi’s Castle is a wet, messy team relay inspired by the classic TV obstacle course. 50 teams of 5 race five lanes at a time through five stages: Soapy Slip, Army Crawl, Balloon Dodge, Hose Gauntlet and Final Barrage. Each runner takes one stage and passes the baton on. Slips and hits cost penalties. Ten heats, two semifinals and a final decide the winner.",
      eventImage: "/assets/fest/Galactic Castle.webp",
      tag: "",
      date: "05 FEB - 06 FEB",
      time: "10:00 AM - 06:00 PM",
      teamSize: "4-5",
      regCount: "",
      registerUrl: "https://riviera.vit.ac.in/events/2027027",
      pocs: [
        { name: '', image: '/assets/team/2026/.webp', phone: '' },
      ],
    },
    {
      eventTitle: "GeoGuessr",
      org: "One minute. One pin. Where on Earth?",
      eventDesc: "VIT-Stellar is hosting a GeoGuessr tournament at Riviera. Teams of two use Street View clues to pin locations on a map. Every team plays 60 locations, with one minute per guess. The top 32 teams by weighted score advance to five Swiss rounds, and the top eight compete in knockout playoffs.",
      eventImage: "/assets/fest/GeoGuessr.webp",
      tag: "",
      date: "11 FEB - 11 FEB",
      time: "09:00 AM - 03:00 PM",
      teamSize: "2",
      regCount: "",
      registerUrl: "https://riviera.vit.ac.in/events/2027028",
      pocs: [
        { name: '', image: '/assets/team/2026/.webp', phone: '' },
      ],
    },
    
  ],
  sponsor: { name: '', logo: '/assets/fest/SBI.webp', url: 'https://sbi.bank.in' },
  sponsorsSubtext: 'Thank you to our Gravitas 2026 sponsor!',
  teamFormEventName: '',
  // The three instruction lists below take the fest deadlines from Supabase.
  teamFormInstructions: (deadlines) => [
    `Last Date to fill the form is ${formatDeadlineNotice(deadlines.teamRegClosingDate)}`,
    'This form is to be filled by the Team Leader only, on behalf of the whole team.',
    'Fill in every field exactly as it should appear on record — double check the details you entered before submitting.',
    'In case of any queries, please feel free to contact Event POC : ',
  ],
  certificateInstructions: (deadlines) => [
    `Last Date to download the certificate is ${formatDeadlineNotice(deadlines.certificatesClosingDate)}`,
    'Sign in with the Google account (Official VIT email).',
    'Certificates for all the events organized by the Astronomy Club – VIT Stellar during graVITas 2026 will be available.',
    'In case of any queries, please feel free to contact the Web & Tech Team Captain : Haneesh Yadav - 9103355700.',
  ],
  feedbackInstructions: (deadlines) => [
    `Last Date to submit feedback is ${formatDeadlineNotice(deadlines.feedbackClosingDate)}`,
    'This form is completely anonymous — no personally identifying information is collected or stored.',
    'If you attended multiple events, please fill this form separately for each event — submit it for one event, then come back and fill it again for the next, since your response is recorded differently per event.',
    'Please be honest and constructive; your responses directly help us improve future events.',
    'In case of any queries, please feel free to contact the Web & Tech Team Captain : Haneesh Yadav - 9103355700.',
  ],
};
