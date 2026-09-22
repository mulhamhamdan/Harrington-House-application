export const seoMetadata = {
  en: {
    welcome: {
      title: "Harrington House Educational Centre | Sidi Bel Abbes, Algeria",
      description: "Harrington House is a premier educational centre in Sidi Bel Abbes, Algeria, dedicated to making quality language, IT, and leadership education accessible to all.",
      ogImage: "/hero-bg.png",
      breadcrumbs: [
        { name: "Home", url: "/?lang=en" }
      ],
      jsonLd: {
        "@type": "WebSite",
        "@id": "https://theharrington.org/?lang=en#website",
        "url": "https://theharrington.org/?lang=en",
        "name": "Harrington House Educational Centre",
        "publisher": { "@id": "https://theharrington.org/#organization" }
      }
    },
    about: {
      title: "About Us & Vision | Harrington House Educational Centre",
      description: "Discover the mission, core values, and leadership of Harrington House in Sidi Bel Abbes, founded by Oxford alumnus Dr. Nadir Kateb.",
      ogImage: "/about-header-bg.png",
      breadcrumbs: [
        { name: "Home", url: "/?lang=en" },
        { name: "About Us", url: "/about?lang=en" }
      ]
    },
    programs: {
      title: "Certified Language & IT Programmes | Harrington House Educational Centre",
      description: "Explore internationally certified English (IELTS/TOEFL), French (DELF/TCF), Spanish, Italian, IT & Digital Skills, and Teacher Training (TOT) tracks.",
      ogImage: "/programs-header-bg.jpeg",
      breadcrumbs: [
        { name: "Home", url: "/?lang=en" },
        { name: "Programmes", url: "/programs?lang=en" }
      ],
      jsonLd: [
        {
          "@type": "Course",
          "name": "International English Language Track (IELTS & TOEFL Prep)",
          "description": "Comprehensive English language education from CEFR A1 to C2, academic writing, and IELTS/TOEFL exam preparation.",
          "provider": { "@id": "https://theharrington.org/#organization" },
          "educationalCredentialAwarded": "Certified by Harrington House & Mindots Academy Dubai",
          "hasCourseInstance": {
            "@type": "CourseInstance",
            "courseMode": ["Onsite", "Online"],
            "inLanguage": "en"
          }
        },
        {
          "@type": "Course",
          "name": "French Language Certification (DELF / DALF / TCF)",
          "description": "Structured French language mastery covering communication skills, grammar, and exam prep for DELF and TCF.",
          "provider": { "@id": "https://theharrington.org/#organization" },
          "educationalCredentialAwarded": "Certified by Harrington House & Mindots Academy Dubai",
          "hasCourseInstance": {
            "@type": "CourseInstance",
            "courseMode": ["Onsite", "Online"],
            "inLanguage": "fr"
          }
        },
        {
          "@type": "Course",
          "name": "IT & Digital Skills Academy",
          "description": "Practical training in software development, web technologies, computer literacy, and digital productivity.",
          "provider": { "@id": "https://theharrington.org/#organization" },
          "educationalCredentialAwarded": "Mindots Certified IT Specialist",
          "hasCourseInstance": {
            "@type": "CourseInstance",
            "courseMode": ["Onsite", "Online"],
            "inLanguage": "en"
          }
        }
      ]
    },
    online: {
      title: "Online Campus | Harrington House Educational Centre",
      description: "Study from home with our flexible online campus. Access certified language, technology, and professional development courses in partnership with Mindots Academy Dubai.",
      ogImage: "/online-header-bg.png",
      breadcrumbs: [
        { name: "Home", url: "/?lang=en" },
        { name: "Online Campus", url: "/online?lang=en" }
      ]
    },
    volunteer: {
      title: "Volunteer & Mentorship | Harrington House Educational Centre",
      description: "Join our vibrant community in Sidi Bel Abbes. Teach languages, mentor digital skills, support educational administration, and gain valuable experience.",
      ogImage: "/volunteer-header.png",
      breadcrumbs: [
        { name: "Home", url: "/?lang=en" },
        { name: "Volunteer", url: "/volunteer?lang=en" }
      ]
    },
    news: {
      title: "News & Events | Harrington House Educational Centre",
      description: "Stay up-to-date with our latest academic announcements, graduation ceremonies, public speaking workshops, and community events.",
      ogImage: "/news-header-bg.png",
      breadcrumbs: [
        { name: "Home", url: "/?lang=en" },
        { name: "News & Events", url: "/news?lang=en" }
      ],
      jsonLd: {
        "@type": "Event",
        "name": "Public Speaking & Leadership Competition",
        "description": "Annual public speaking event empowering young scholars in Sidi Bel Abbes.",
        "organizer": { "@id": "https://theharrington.org/#organization" },
        "location": {
          "@type": "Place",
          "name": "Harrington House Educational Centre",
          "address": {
            "@type": "PostalAddress",
            "addressLocality": "Sidi Bel Abbes",
            "addressCountry": "DZ"
          }
        }
      }
    },
    enrol: {
      title: "Admissions & Scholarships | Harrington House Educational Centre",
      description: "Apply online for certified language, IT, and leadership courses at Harrington House. Fully-funded and partial scholarships are available for deserving learners.",
      ogImage: "/admissions-header-bg.png",
      breadcrumbs: [
        { name: "Home", url: "/?lang=en" },
        { name: "Admissions", url: "/enrol?lang=en" }
      ],
      jsonLd: {
        "@type": "FAQPage",
        "mainEntity": [
          {
            "@type": "Question",
            "name": "Are scholarships available at Harrington House?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "Yes! Harrington House offers fully-funded and partial scholarships for priority groups, including underserved communities and high-achieving female learners."
            }
          },
          {
            "@type": "Question",
            "name": "Are Harrington House certificates internationally recognized?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "Yes, our certifications are delivered in direct partnership with Mindots Academy Dubai, ensuring international credibility."
            }
          },
          {
            "@type": "Question",
            "name": "Can I study online from anywhere in Algeria?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "Absolutely. Our Online Campus provides live classes, digital course materials, and interactive tutoring accessible across Algeria and worldwide."
            }
          }
        ]
      }
    },
    placement: {
      title: "English Placement Exam & CEFR Certification | Harrington House Educational Centre",
      description: "Official adaptive English language placement assessment at Harrington House. Evaluate your CEFR proficiency level (A1-C2) and print your official certificate.",
      ogImage: "/hero-bg.png",
      breadcrumbs: [
        { name: "Home", url: "/?lang=en" },
        { name: "Placement Exam", url: "/placement?lang=en" }
      ]
    }
  },
  ar: {
    welcome: {
      title: "مركز هارينغتون هاوس التعليمي | سيدي بلعباس، الجزائر",
      description: "هارينغتون هاوس هو مركز تعليمي رائد في سيدي بلعباس، الجزائر، مكرس لجعل التعليم عالي الجودة في اللغات والتكنولوجيا متاحاً للجميع.",
      ogImage: "/hero-bg.png",
      breadcrumbs: [
        { name: "الرئيسية", url: "/?lang=ar" }
      ],
      jsonLd: {
        "@type": "WebSite",
        "@id": "https://theharrington.org/?lang=ar#website",
        "url": "https://theharrington.org/?lang=ar",
        "name": "مركز هارينغتون هاوس التعليمي",
        "publisher": { "@id": "https://theharrington.org/#organization" }
      }
    },
    about: {
      title: "من نحن ورؤيتنا | مركز هارينغتون هاوس التعليمي",
      description: "تعرف على رسالة وقيم وقيادة هارينغتون هاوس في سيدي بلعباس، الذي أسسه الدكتور نادر كاتب خريج جامعة أكسفورد.",
      ogImage: "/about-header-bg.png",
      breadcrumbs: [
        { name: "الرئيسية", url: "/?lang=ar" },
        { name: "من نحن", url: "/about?lang=ar" }
      ]
    },
    programs: {
      title: "البرامج والدورات التعليمية المعتمدة | مركز هارينغتون هاوس",
      description: "استكشف دورات اللغات المعتمدة دولياً (الإنجليزية، الفرنسية، الإسبانية، الإيطالية)، مهارات التكنولوجيا، وتدريب المعلمين.",
      ogImage: "/programs-header-bg.jpeg",
      breadcrumbs: [
        { name: "الرئيسية", url: "/?lang=ar" },
        { name: "البرامج والدورات", url: "/programs?lang=ar" }
      ],
      jsonLd: [
        {
          "@type": "Course",
          "name": "مسار اللغة الإنجليزية الدولي (تحضير آيلتس وتوفل)",
          "description": "تعليم شامل للغة الإنجليزية من المستويات الأولى إلى المتقدمة، والكتابة الأكاديمية والتحضير لامتحانات آيلتس وتوفل.",
          "provider": { "@id": "https://theharrington.org/#organization" },
          "educationalCredentialAwarded": "شهادة معتمدة من هارينغتون هاوس وأكاديمية مايندتس دبي"
        },
        {
          "@type": "Course",
          "name": "شهادة اللغة الفرنسية (DELF / TCF)",
          "description": "إتقان اللغة الفرنسية والتواصل الشفهي والكتابي والتحضير للامتحانات المعتمدة.",
          "provider": { "@id": "https://theharrington.org/#organization" },
          "educationalCredentialAwarded": "شهادة معتمدة من هارينغتون هاوس وأكاديمية مايندتس دبي"
        }
      ]
    },
    online: {
      title: "التعليم الرقمي عن بعد | مركز هارينغتون هاوس التعليمي",
      description: "ادرس من منزلك عبر منصتنا الرقمية المرنة. احصل على شهادات معتمدة في اللغات والتكنولوجيا بالتعاون مع أكاديمية مايندتس دبي.",
      ogImage: "/online-header-bg.png",
      breadcrumbs: [
        { name: "الرئيسية", url: "/?lang=ar" },
        { name: "التعليم الرقمي", url: "/online?lang=ar" }
      ]
    },
    volunteer: {
      title: "فرص التطوع والتوجيه | مركز هارينغتون هاوس التعليمي",
      description: "انضم إلى مجتمعنا التعاوني في سيدي بلعباس. ساهم في تعليم اللغات، وتوجيه المهارات الرقمية، والدعم الإداري.",
      ogImage: "/volunteer-header.png",
      breadcrumbs: [
        { name: "الرئيسية", url: "/?lang=ar" },
        { name: "التطوع", url: "/volunteer?lang=ar" }
      ]
    },
    news: {
      title: "الأخبار والفعاليات | مركز هارينغتون هاوس التعليمي",
      description: "تابع آخر الإعلانات والفعاليات القادمة وحفلات التخرج ومسابقات الخطابة والورشات التدريبية.",
      ogImage: "/news-header-bg.png",
      breadcrumbs: [
        { name: "الرئيسية", url: "/?lang=ar" },
        { name: "الأخبار والفعاليات", url: "/news?lang=ar" }
      ]
    },
    enrol: {
      title: "القبول والمنح الدراسية | مركز هارينغتون هاوس التعليمي",
      description: "سجل الآن في دورات هارينغتون هاوس عبر الإنترنت. تتوفر منح دراسية ممولة بالكامل وجزئية للفئات المستحقة.",
      ogImage: "/admissions-header-bg.png",
      breadcrumbs: [
        { name: "الرئيسية", url: "/?lang=ar" },
        { name: "التسجيل والقبول", url: "/enrol?lang=ar" }
      ],
      jsonLd: {
        "@type": "FAQPage",
        "mainEntity": [
          {
            "@type": "Question",
            "name": "هل تتوفر منح دراسية في مركز هارينغتون هاوس؟",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "نعم! يقدم مركز هارينغتون هاوس منحاً دراسية ممولة بالكامل وجزئية للفئات المستحقة والمتميزات من الطلبة."
            }
          },
          {
            "@type": "Question",
            "name": "هل شهادات هارينغتون هاوس معترف بها دولياً؟",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "نعم، تصدر الشهادات بالشراكة المباشرة مع أكاديمية مايندتس دبي مما يمنحها مصداقية دولية."
            }
          }
        ]
      }
    },
    placement: {
      title: "امتحان تحديد المستوى واستخراج الشهادات | مركز هارينغتون هاوس التعليمي",
      description: "اختبار تحديد المستوى التكيفي المعيار المعتمد في اللغة الإنجليزية (A1-C2) مع إصدار وتوثيق الشهادات الرسمية للطالب.",
      ogImage: "/hero-bg.png",
      breadcrumbs: [
        { name: "الرئيسية", url: "/?lang=ar" },
        { name: "تحديد المستوى", url: "/placement?lang=ar" }
      ]
    }
  },
  fr: {
    welcome: {
      title: "Harrington House Educational Centre | Sidi Bel Abbès, Algérie",
      description: "Harrington House est un centre éducatif de premier plan à Sidi Bel Abbès, Algérie, dédié à l'accès à une éducation de qualité en langues, informatique et leadership.",
      ogImage: "/hero-bg.png",
      breadcrumbs: [
        { name: "Accueil", url: "/?lang=fr" }
      ],
      jsonLd: {
        "@type": "WebSite",
        "@id": "https://theharrington.org/?lang=fr#website",
        "url": "https://theharrington.org/?lang=fr",
        "name": "Harrington House Educational Centre",
        "publisher": { "@id": "https://theharrington.org/#organization" }
      }
    },
    about: {
      title: "À propos & Vision | Harrington House Educational Centre",
      description: "Découvrez la mission, les valeurs et la direction de Harrington House à Sidi Bel Abbès, fondé par le Dr Nadir Kateb, diplômé d'Oxford.",
      ogImage: "/about-header-bg.png",
      breadcrumbs: [
        { name: "Accueil", url: "/?lang=fr" },
        { name: "À propos", url: "/about?lang=fr" }
      ]
    },
    programs: {
      title: "Programmes & Certifications | Harrington House Educational Centre",
      description: "Explorez nos cours de langues certifiés (Anglais, Français, Espagnol, Italien), compétences numériques et formation de formateurs (TOT).",
      ogImage: "/programs-header-bg.jpeg",
      breadcrumbs: [
        { name: "Accueil", url: "/?lang=fr" },
        { name: "Programmes", url: "/programs?lang=fr" }
      ]
    },
    online: {
      title: "Campus en Ligne | Harrington House Educational Centre",
      description: "Étudiez depuis chez vous grâce à notre campus en ligne flexible. Obtenez une éducation certifiée en langues et informatique en partenariat avec Mindots Academy Dubai.",
      ogImage: "/online-header-bg.png",
      breadcrumbs: [
        { name: "Accueil", url: "/?lang=fr" },
        { name: "Campus en Ligne", url: "/online?lang=fr" }
      ]
    },
    volunteer: {
      title: "Bénévolat & Mentorat | Harrington House Educational Centre",
      description: "Rejoignez notre communauté à Sidi Bel Abbès. Enseignez les langues, accompagnez le développement des compétences numériques et enrichissez votre expérience.",
      ogImage: "/volunteer-header.png",
      breadcrumbs: [
        { name: "Accueil", url: "/?lang=fr" },
        { name: "Bénévolat", url: "/volunteer?lang=fr" }
      ]
    },
    news: {
      title: "Actualités & Événements | Harrington House Educational Centre",
      description: "Restez informé des dernières annonces, événements académiques, cérémonies de remise des diplômes et concours d'éloquence.",
      ogImage: "/news-header-bg.png",
      breadcrumbs: [
        { name: "Accueil", url: "/?lang=fr" },
        { name: "Actualités", url: "/news?lang=fr" }
      ]
    },
    enrol: {
      title: "Admissions & Bourses | Harrington House Educational Centre",
      description: "Inscrivez-vous en ligne aux cours certifiés de Harrington House. Des bourses complètes et partielles sont accordées aux candidats éligibles.",
      ogImage: "/admissions-header-bg.png",
      breadcrumbs: [
        { name: "Accueil", url: "/?lang=fr" },
        { name: "Admissions", url: "/enrol?lang=fr" }
      ]
    },
    placement: {
      title: "Test de Niveau & Certification | Harrington House Educational Centre",
      description: "Évaluation officielle adaptative du niveau d'anglais (CEFR A1-C2) à Harrington House avec génération de certificat officiel.",
      ogImage: "/hero-bg.png",
      breadcrumbs: [
        { name: "Accueil", url: "/?lang=fr" },
        { name: "Test de Niveau", url: "/placement?lang=fr" }
      ]
    }
  }
};
