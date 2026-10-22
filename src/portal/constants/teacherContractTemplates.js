/**
 * Harrington House Educational Centre - Teacher Employment & Teaching Contract Templates
 * Supports 3 official languages: Arabic (العربية), English, and French (Français).
 * All clauses are legally sound, balanced, and comprehensively cover:
 * 1. Teacher Rights & Financial Compensation
 * 2. Institutional Ethics & Professional Conduct
 * 3. Classroom Management & Pedagogical Delivery
 * 4. Quality Assurance, Student Retention & Penalties for Incompetence/Negligence
 * 5. Contract Duration, Probation & Termination
 * 6. Governing Law & Jurisdiction
 */

export const DEFAULT_CONTRACT_CLAUSES = [
  {
    id: 'clause_rights',
    category: 'rights',
    isDefault: true,
    title: {
      ar: 'البند الأول: حقوق الأستاذ والمستحقات المالية والبيئة الأكاديمية',
      en: 'Article 1: Instructor Rights, Remuneration & Academic Environment',
      fr: 'Article 1 : Droits de l’Enseignant, Rémunération et Environnement Académique'
    },
    content: {
      ar: `1.1. يلتزم المعهد بسداد الأتعاب التدريسية المتفق عليها المحددة بـ ({{hourly_rate}} د.ج / ساعة تدريسية معتمدة)، وذلك وفق مسير مالي دوري شهري منتظم في الأسبوع الأول من كل شهر تقويمي دون أي تأخير غير مبرر.
1.2. يوفر المعهد للأستاذ بيئة تدريسية نموذجية وقاعات مجهزة بالوسائط السمعية والبصرية وأجهزة العرض وشبكة الإنترنت، مع تمكينه مجاناً من الوصول إلى المناهج المعتمدة والكتب الإلكترونية والمصادر التعليمية اللازمة.
1.3. يضمن المعهد الاستقلالية البيداغوجية للأستاذ في اختيار الطرائق التدريسية التفاعلية التي تتناسب مع قدرات الطلاب، بما لا يتعارض مع الأهداف العامة للمنهاج ولوائح المعهد الداخلية.
1.4. يحق للأستاذ الحصول على شهادة خبرة أكاديمية واعتماد تدريسي رسمي من المعهد موثق برقم تسلسلي ورمز QR دولي يوضح عدد الساعات التدريسية المنجزة والمقررات التي قام بتدريسها وتقييم أدائه المهني.
1.5. يلتزم المعهد بالحفاظ على كرامة ومكانة الأستاذ الأدبية والمعنوية والدفاع عنه ضد أي تعدٍ أو سلوك غير لائق من أي جهة أو طالب طيلة قيامه بمهامه داخل الحرم الأكاديمي.`,
      en: `1.1. The Institute commits to paying the agreed instructional remuneration of ({{hourly_rate}} DZD per accredited teaching hour) on a regular monthly payment cycle during the first week of each calendar month without unjustified delay.
1.2. The Institute shall provide modern pedagogical facilities, audio-visual technology, multimedia projectors, and high-speed internet, along with complimentary access to official curricula, e-books, and instructional resources.
1.3. The Institute guarantees academic and pedagogical autonomy in selecting communicative teaching methodologies tailored to learner abilities, consistent with official curriculum objectives and institute regulations.
1.4. The Instructor is entitled to receive an official Certificate of Teaching Experience and accreditation carrying a unique verification serial and QR code detailing completed instructional hours, courses taught, and performance record.
1.5. The Institute shall uphold the instructor’s professional dignity and moral standing, ensuring a secure and respectful environment free from harassment during all academic duties.`,
      fr: `1.1. L'Institut s'engage à verser les honoraires d'enseignement convenus de ({{hourly_rate}} DZD par heure pédagogique homologuée) selon un échéancier mensuel régulier durant la première semaine de chaque mois civil, sans retard injustifié.
1.2. L'Institut met à la disposition de l'enseignant des salles modernes dotées d'équipements audiovisuels, de vidéoprojecteurs et d'un accès internet haut débit, ainsi qu'un accès gratuit aux manuels et supports pédagogiques officiels.
1.3. L'Institut garantit l'autonomie pédagogique de l'enseignant dans le choix de méthodes interactives adaptées aux apprenants, dans le respect des objectifs du programme et du règlement intérieur.
1.4. L'enseignant a droit à une attestation d'expérience professionnelle officielle délivrée par l'Institut, comportant un numéro de série et un QR code d'authentification certifiant le volume horaire et les cours dispensés.
1.5. L'Institut veille à la préservation de la considération morale et de la dignité professionnelle de l'enseignant et assure sa protection contre tout comportement irrespectueux au sein de l'établissement.`
    }
  },
  {
    id: 'clause_ethics',
    category: 'ethics',
    isDefault: true,
    title: {
      ar: 'البند الثاني: الانضباط المهني والسلوك المؤسسي وسرية المعلومات ومكافحة المنافسة',
      en: 'Article 2: Professional Ethics, Punctuality, Confidentiality & Non-Solicitation',
      fr: 'Article 2 : Éthique Professionnelle, Ponctualité, Confidentialité et Non-Concurrence'
    },
    content: {
      ar: `2.1. يلتزم الأستاذ بالحضور والانضباط الصارم وفق جدول الحصص المعتمد، والتواجد داخل مقر المعهد قبل موعد بدء الحصة بعشر (10) دقائق على الأقل للتأكد من جاهزية الوسائل واستقبال الطلاب في الموعد المحدد بدقة.
2.2. يتعين على الأستاذ الظهور بمظهر مهني لائق يتناسب مع رسالة وهيبة الصرح التعليمي، والتعامل مع كافة الطلاب والزملاء والإداريين بقمة اللباقة والاحترام المتبادل.
2.3. يتعهد الأستاذ بالحفاظ على السرية المطلقة لبيانات الطلاب وأولياء الأمور والمراسلات الداخلية وسجلات التقدم الأكاديمي، ويمتنع كلياً عن مشاركة أي معلومات تخص المعهد أو خططه التشغيلية مع أي أطراف ثالثة.
2.4. حظر المنافسة واستقطاب الطلاب: يحظر تماماً ومطلقاً على الأستاذ استقطاب طلاب المعهد أو تحويلهم لدروس خصوصية منزلية، أو حثهم على الانضمام لأي مراكز تعليمية أو مبادرات خارجية منافسة لمعهد هارينغتون، سواء بأجر أو بغير أجر، ويعتبر ذلك خطأً جسيماً يوجب الفسخ الفوري للعقد مع حق المعهد في المطالبة بالتعويض المالي الكامل عن الأضرار المترتبة.`,
      en: `2.1. The Instructor must strictly adhere to the approved timetable and arrive at the Institute at least ten (10) minutes prior to session commencement to ensure pedagogical readiness and punctual learner reception.
2.2. The Instructor shall maintain exemplary professional conduct and appropriate attire befitting an elite academic institution, treating learners, colleagues, and administration with utmost courtesy and respect.
2.3. Absolute Confidentiality: The Instructor undertakes to maintain strict confidentiality regarding student personal records, contact lists, grades, and internal operational plans, and shall not disclose proprietary information to third parties.
2.4. Non-Solicitation & Non-Competition: The Instructor is strictly prohibited from soliciting, redirecting, or tutoring enrolled Harrington House students privately or at competing establishments, with or without compensation. Any violation constitutes gross misconduct entitling the Institute to immediate termination with cause and legal pursuit for full financial damages.`,
      fr: `2.1. L'enseignant s'engage à respecter scrupuleusement les plannings officiels et à être présent au moins dix (10) minutes avant le début du cours pour préparer ses supports et accueillir les étudiants à l'heure exacte.
2.2. L'enseignant doit adopter une tenue soignée et une attitude exemplaire reflétant le prestige de l'institution, en interagissant avec bienveillance et professionnalisme envers les apprenants et le personnel.
2.3. Confidentialité absolue : L'enseignant est tenu au secret professionnel concernant les dossiers des étudiants, les coordonnées et les documents internes, et s'interdit toute divulgation à des tiers.
2.4. Clause de non-démarchage et non-concurrence : Il est strictement interdit à l'enseignant de détourner les étudiants de l'Institut vers des cours particuliers à domicile ou des établissements concurrents. Toute infraction constitue une faute grave entraînant la rupture immédiate du contrat et des poursuites en dommages-intérêts.`
    }
  },
  {
    id: 'clause_classroom',
    category: 'classroom',
    isDefault: true,
    title: {
      ar: 'البند الثالث: إدارة الحصة التعليمية والواجبات البيداغوجية والتقييم الدوري',
      en: 'Article 3: Classroom Management, Pedagogical Delivery & Continuous Assessment',
      fr: 'Article 3 : Gestion de Classe, Obligations Pédagogiques et Évaluation Continue'
    },
    content: {
      ar: `3.1. الالتزام بالخطة التدريسية والمنهج المعتمد الصادر عن الإدارة الأكاديمية لمعهد هارينغتون، مع إعداد الحصص بيداغوجياً واستخدام وسائل تفاعلية تشجع على المشاركة النشطة لكافة الطلاب دون استثناء.
3.2. إدارة الحضور والغياب: يلتزم الأستاذ برصد حضور وغياب وتأخرات الطلاب في بداية كل حصة بدقة وتسجيلها فورياً عبر بوابة المعهد الإلكترونية، مع إشعار الإدارة فور ملاحظة غياب متكرر لأي طالب لتدارك الأمر مبكراً.
3.3. التقييم المستمر والاختبارات: يلتزم الأستاذ بوضع ومتابعة التقييمات التكوينية، وتصحيح الواجبات والاختبارات الدورية في غضون 48 ساعة وإعادة التغذية الراجعة البناءة للطلاب، وتسليم كشوف النقاط التفصيلية للإدارة الأكاديمية في المواعيد المحددة.
3.4. البيئة الصفية الإيجابية: يتولى الأستاذ قيادة الفصل بروح تربوية ملهمة، ويحظر عليه حظراً قاطعاً ممارسة أي شكل من أشكال التمييز أو التهكم أو استخدام العبارات المحبطة، وعليه خلق بيئة آمنة تشجع على طرح التساؤلات وبناء الثقة بالنفس.`,
      en: `3.1. Strict adherence to the approved syllabus and lesson plans established by the Academic Directorate, ensuring thorough lesson preparation and dynamic student-centred teaching methodologies.
3.2. Attendance Logging & Early Warning: The Instructor is required to log student attendance and punctuality into the Institute's digital portal within the first 15 minutes of each session and promptly notify administration of recurring student absenteeism.
3.3. Continuous Assessment & Feedback: The Instructor shall conduct scheduled formative assessments, grade assignments within 48 hours, deliver constructive individual feedback, and submit official grade sheets to the administration on time.
3.4. Positive Learning Environment: The Instructor shall foster an encouraging, inclusive classroom climate. Any form of ridicule, verbal belittling, or discrimination is strictly prohibited. The Instructor is expected to motivate learners and build their academic confidence.`,
      fr: `3.1. Respect scrupuleux du syllabus et des objectifs pédagogiques définis par la Direction des études, avec préparation rigoureuse de chaque séance et utilisation de techniques pédagogiques interactives.
3.2. Suivi de l'assiduité : L'enseignant doit consigner les présences, absences et retards sur le portail numérique de l'Institut dès l'entame du cours et signaler immédiatement toute absence répétée afin de prévenir le décrochage.
3.3. Évaluations et retours constructifs : Réalisation des contrôles continus, correction des devoirs sous 48 heures avec retours personnalisés bienveillants et remise des relevés de notes aux dates prescrites.
3.4. Climat de classe stimulant : L'enseignant instaure un environnement d'apprentissage respectueux et sécurisant. Toute forme d'ironie, de discrimination ou de propos dévalorisants est formellement bannie.`
    }
  },
  {
    id: 'clause_retention_penalties',
    category: 'retention_penalties',
    isDefault: true,
    title: {
      ar: 'البند الرابع: ضمان الجودة ومسؤولية الأستاذ عن تسرب الطلاب والغرامات المترتبة',
      en: 'Article 4: Quality Assurance, Retention Accountability & Dropout Financial Penalties',
      fr: 'Article 4 : Assurance Qualité, Responsabilité du Décrochage et Pénalités Financières'
    },
    content: {
      ar: `4.1. ضمان جودة التدريس واستقرار الفوج: يقر الأستاذ بأن رضا الطلاب واستمرارهم في دوراتهم التعليمية يمثلان جوهر سمعة ومسؤولية المعهد. وعليه، يلتزم ببذل أقصى عناية مهنية للحفاظ على نسبة حضور واستبقاء لا تقل عن 90% من المسجلين في فوجه.
4.2. تسرب الطلاب الناجم عن التقصير البيداغوجي أو الإهمال: في حال حدوث تسرب أو انقطاع أو انسحاب للطلاب من الدورة، وثبت بناءً على استبيانات الرضا والتحقيق الأكاديمي الميداني ومطابقة الوقائع أن ذلك الانسحاب يعود مباشرة إلى:
   - ضعف الكفاءة التدريسية أو عدم إتقان المادة العلمية.
   - عدم التحضير الجيد للحصص أو إعطائها بطريقة نمطية رتيبة ومملة لا تفي بالمعايير المعتمدة.
   - التأخرات المتكررة أو التغيب المفاجئ دون عذر قاهر مما شتت استقرار الدورة.
   - سوء المعاملة أو الفظاظة في التفاعل مع الطلاب أو إهمال الرد على استفساراتهم وملاحظاتهم.
4.3. الإجراءات والغرامات المالية التعويضية:
   أولاً: توجيه إنذار خطي أول للأستاذ مع إخضاعه لتدقيق ومرافقة بيداغوجية إلزامية من الإدارة لتصحيح المسار خلال أسبوع.
   ثانياً: في حال تكرار الخطأ أو عدم الاستجابة مما أدى إلى انسحاب طالب أو أكثر وتكبيد المعهد خسارة مالية؛ تطبق بحق الأستاذ غرامة مالية تعويضية تخصم من مستحقاته المالية، تحتسب بما يعادل نسبة (50%) من الرسوم التعليمية المستحقة للطلاب المتسربين بسبب تقصيره أو خصم أتعاب الحصص التي وقع فيها التقصير.
   ثالثاً: في حالة التسرب الجماعي (انسحاب ثلث الفوج فأكثر) الناتج عن خطأ الأستاذ الجسيم، أو تسببه في إلغاء الفوج؛ يحق للمعهد الفسخ الفوري للعقد مع خصم مستحقات ذلك الفوج ومطالبة الأستاذ بتعويض يعادل الضرر المالي الفعلي اللاحق بالمعهد جراء ذلك الإخلال.`,
      en: `4.1. Commitment to Pedagogical Retention: The Instructor acknowledges that learner retention and satisfaction are paramount to the Institute’s reputation. The Instructor undertakes to maintain a minimum retention and satisfaction threshold of 90% in assigned cohorts.
4.2. Attribution of Student Attrition: If student dropouts, course withdrawals, or cohort cancellations occur and official administrative investigations (including student feedback surveys, class audits, and attendance records) verify that such attrition resulted directly from:
   - Demonstrated pedagogical incompetence or lack of subject-matter mastery.
   - Inadequate preparation, monotonous lecturing failing to meet Harrington House communicative standards.
   - Repeated tardiness, unexcused absenteeism, or arbitrary class cancellations disrupting learning rhythm.
   - Unprofessional demeanor, disparaging remarks, or neglect of learner academic concerns.
4.3. Disciplinary Escalation & Compensatory Penalties:
   Stage 1: A formal written notice and mandatory pedagogical review supervised by the Academic Directorate within 7 days.
   Stage 2 (Financial Penalties): If non-compliance persists resulting in student withdrawals, a compensatory penalty will be deducted from the Instructor's remuneration, calculated at up to 50% of the tuition value of lost students or forfeiture of teaching fees for the impacted sessions.
   Stage 3 (Gross Negligence & Group Disbandment): In the event of mass student abandonment (one-third of the class or more) or course cancellation resulting directly from instructor misconduct or failure, the Institute reserves the legal right to terminate the contract immediately without compensation, reserving full claims for financial and reputational damages.`,
      fr: `4.1. Garantie de qualité et maintien des effectifs : L'enseignant reconnaît que la fidélisation et la satisfaction des apprenants constituent un engagement fondamental. Il s'engage à maintenir un taux d'assiduité et de rétention d'au moins 90 % au sein de son groupe.
4.2. Responsabilité en cas de déperdition scolaire : Tout désistement, abandon ou défection d'étudiants imputable de manière formelle et documentée (enquêtes de satisfaction, audits de classe, réclamations écrites) aux manquements suivants :
   - Incompétence pédagogique avérée ou maîtrise insuffisante du programme enseigné.
   - Défaut de préparation des cours ou méthode magistrale passive non conforme aux exigences d'excellence.
   - Retards itératifs ou absences injustifiées désorganisant la progression pédagogique.
   - Attitude discourtoise, propos blessants ou indifférence face aux difficultés éprouvées par les apprenants.
4.3. Sanctions graduées et pénalités financières :
   Étape 1 : Notification d'un avertissement écrit avec audit pédagogique obligatoire par la Direction dans un délai de 7 jours.
   Étape 2 (Pénalités pécuniaires) : En cas de persistance causant la défection d'un ou plusieurs apprenants, une retenue compensatoire sera appliquée sur les émoluments de l'enseignant, équivalant à 50 % des frais d'inscription des apprenants perdus ou la suspension des honoraires des séances litigieuses.
   Étape 3 (Dissolution du groupe et faute lourde) : Si l'abandon touche un tiers ou plus de l'effectif ou entraîne la fermeture du cours par faute de l'enseignant, l'Institut procède à la résiliation immédiate du contrat pour faute lourde sans indemnité, avec recours en réparation du préjudice financier et moral subi.`
    }
  },
  {
    id: 'clause_term_termination',
    category: 'term_termination',
    isDefault: true,
    title: {
      ar: 'البند الخامس: مدة العقد وفترة التجربة وآليات الإنهاء',
      en: 'Article 5: Contract Term, Probation Period & Termination Conditions',
      fr: 'Article 5 : Durée du Contrat, Période d’Essai et Modalités de Résiliation'
    },
    content: {
      ar: `5.1. يسري هذا العقد اعتباراً من تاريخ توقيعه ({{start_date}}) وحتى ({{end_date}})، ويكون قابلاً للتجديد بموافقة خطية صريحة من الطرفين.
5.2. فترة التجربة: يخضع الأستاذ لفترة تجربة وتقييم مهني مدتها ({{probation_months}} أشهر)، يحق للمعهد خلالها إنهاء التعاقد بإخطار مدته سبعة (7) أيام إذا أظهرت تقارير التقييم البيداغوجي عدم الملاءمة لمتطلبات المعهد.
5.3. الإنهاء الرضائي بإشعار مسبق: يحق لأي من الطرفين إنهاء هذا العقد بإخطار كتابي رسمي مدته ثلاثون (30) يوماً، شريطة أن يلتزم الأستاذ بإتمام المقررات والحصص التي بدأها بالفعل وتسليم كافة كشوف النقاط وسجلات الطلاب دون إلحاق أي ضرر بالمسار التعليمي للطلاب.
5.4. الفسخ الفوري المبرر: يفسخ العقد فوراً وبقوة القانون دون حاجة لإنذار أو تعويض في حالات: ارتكاب خطأ جسيم، إفشاء أسرار المعهد، الإضرار العمدي بالطلاب، التغيب المستمر لأكثر من ثلاث حصص متتالية دون إذن مسبق، أو مخالفة بند حظر المنافسة وتسريب الطلاب.`,
      en: `5.1. This contract enters into force on ({{start_date}}) and remains valid until ({{end_date}}), renewable upon mutual written consent.
5.2. Probationary Period: The Instructor is subject to a performance and pedagogical probation period of ({{probation_months}} months), during which the Institute may terminate the engagement with 7 days notice if academic evaluations indicate incompatibility with quality standards.
5.3. Mutual Termination with Notice: Either party may terminate this agreement by providing thirty (30) days prior written notice, subject to the condition that the Instructor completes ongoing active modules, grades all assessments, and submits complete student records to protect learner academic continuity.
5.4. Immediate Termination for Cause: The contract shall be terminated immediately without prior notice or severance pay in cases of: gross professional misconduct, breach of confidentiality, intentional harm to learners, unexcused absence for three (3) consecutive sessions, or breach of the non-solicitation and anti-attrition provisions.`,
      fr: `5.1. Le présent contrat prend effet le ({{start_date}}) et expire le ({{end_date}}), renouvelable par accord exprès et écrit des parties.
5.2. Période d'essai : L'enseignant est soumis à une période d'essai et d'évaluation pédagogique de ({{probation_months}} mois), durant laquelle l'Institut peut mettre fin au contrat avec un préavis de 7 jours si les évaluations révèlent une inadéquation aux standards de qualité.
5.3. Résiliation ordinaire avec préavis : Chacune des parties peut résilier le contrat sous réserve d'un préavis écrit de trente (30) jours, à la condition expresse que l'enseignant achève les cycles d'enseignement engagés et remette l'ensemble des évaluations et relevés de notes.
5.4. Résiliation immédiate pour faute : Le contrat est résilié de plein droit sans préavis ni indemnité dans les cas suivants : faute professionnelle lourde, violation de la confidentialité, absence injustifiée à trois (3) séances consécutives, ou non-respect de l'interdiction de détournement d'étudiants.`
    }
  },
  {
    id: 'clause_legal',
    category: 'legal',
    isDefault: true,
    title: {
      ar: 'البند السادس: المرجعية القانونية والاختصاص القضائي والنسخ الرسمية',
      en: 'Article 6: Governing Law, Dispute Resolution & Official Counterparts',
      fr: 'Article 6 : Droit Applicable, Règlement des Différends et Exemplaires'
    },
    content: {
      ar: `6.1. يخضع هذا العقد ويفسر وفقاً للقوانين والأنظمة المعمول بها في الجمهورية الجزائرية الديمقراطية الشعبية والمعايير المنظمة للتعليم والتدريب المهني.
6.2. في حال حدوث أي نزاع أو خلاف ينشأ عن تفسير أو تطبيق بنود هذا العقد، يبذل الطرفان أقصى جهد لحله بالطرق الودية عبر الحوار الأكاديمي المباشر خلال 15 يوماً.
6.3. في حال تعذر التسوية الودية، ينعقد الاختصاص القضائي الحصري للمحاكم المختصة إقليمياً في مدينة سيدي بلعباس.
6.4. حُرر هذا العقد من نسختين أصليتين متطابقتين باللغة المختارة رسمياً، بيد كل طرف نسخة للعمل بموجبها والالتزام التام بكافة بنودها، ويحمل كل منهما نفس القوة الإلزامية والقانونية.`,
      en: `6.1. This contract shall be governed by and construed in accordance with the laws and regulations in force in the People's Democratic Republic of Algeria and accredited professional education standards.
6.2. In the event of any dispute arising from the interpretation or execution of this contract, both parties shall exert every effort to achieve an amicable settlement through academic dialogue within 15 days.
6.3. Failing amicable settlement, exclusive jurisdiction shall belong to the competent courts of Sidi Bel Abbès.
6.4. Executed in two (2) authentic original counterparts in the officially chosen language, one copy delivered to each party for full enforcement, both having equal legal standing.`,
      fr: `6.1. Le présent contrat est régi et interprété conformément aux lois et règlements en vigueur en République Algérienne Démocratique et Populaire ainsi qu'aux normes régissant la formation professionnelle.
6.2. Tout litige relatif à l'interprétation ou à l'exécution du contrat fera l'objet d'une tentative de conciliation amiable dans un délai de 15 jours.
6.3. À défaut de résolution amiable, compétence exclusive est attribuée aux tribunaux territorialement compétents de Sidi Bel Abbès.
6.4. Fait en deux (2) exemplaires originaux dans la langue officiellement retenue, chaque partie reconnaissant avoir reçu le sien pour valoir et servir ce que de droit.`
    }
  }
];

export const CONTRACT_UI_TEXT = {
  ar: {
    modalTitle: 'عقد عمل وتدريس احترافي',
    modalSubtitle: 'معهد هارينغتون للتعليم واللغات — سيدي بلعباس',
    badgeRegistered: '✓ مسجل رسمياً بقاعدة البيانات',
    badgeDraft: 'مسودة عقد قابلة للتخصيص',
    tabPreview: 'معاينة العقد والطباعة',
    tabEdit: 'تعديل وتخصيص البنود',
    tabMeta: 'البيانات والأطراف',
    languageSelector: 'لغة العقد:',
    actions: {
      print: 'طباعة العقد الرسمي (A4)',
      save: 'حفظ وتثبيت العقد',
      saving: 'جاري الحفظ...',
      resetClauses: 'استعادة البنود النموذجية',
      addClause: 'إضافة بند مخصص جديد',
      deleteClause: 'حذف البند',
      moveUp: 'تحريك لأعلى',
      moveDown: 'تحريك لأسفل',
      close: 'إغلاق',
      edit: 'تعديل البنود',
      preview: 'معاينة العقد'
    },
    metaFields: {
      contractNumber: 'رقم العقد التسلسلي',
      teacherName: 'اسم الأستاذ المتعاقد (الطرف الثاني)',
      teacherNameEn: 'اسم الأستاذ بالحروف اللاتينية',
      nationalId: 'رقم بطاقة الهوية / جواز السفر',
      phone: 'رقم الهاتف',
      email: 'البريد الإلكتروني',
      specialization: 'المادة / التخصص التدريسي',
      hourlyRate: 'الأجر بالساعة التدريسية (د.ج)',
      weeklyHours: 'الساعات الأسبوعية المتوقعة',
      contractType: 'طبيعة التعاقد',
      probationMonths: 'فترة التجربة (بالأشهر)',
      startDate: 'تاريخ بداية السريان',
      endDate: 'تاريخ انتهاء العقد',
      issueDate: 'تاريخ تحرير العقد',
      status: 'حالة العقد',
      notes: 'ملاحظات وشروط خاصة إضافية'
    },
    contractTypes: {
      part_time: 'تدريس بدوام جزئي (بالساعة)',
      full_time: 'تدريس بدوام كلي متعاقد',
      semester: 'تكليف فصلي محدد المدة'
    },
    contractStatus: {
      signed: 'معتمد وموقع',
      pending: 'قيد التوقيع والمراجعة',
      draft: 'مسودة أولية'
    },
    clauseForm: {
      titleLabel: 'عنوان البند:',
      contentLabel: 'نص البند والصياغة القانونية:',
      categoryLabel: 'تصنيف البند:',
      newClauseDefaultTitle: 'بند إضافي: شروط وتفاهمات خاصة',
      newClauseDefaultContent: 'يتفق الطرفان على الالتزام بالتالي:\n1. ...\n2. ...',
      categories: {
        rights: 'حقوق الأستاذ والمالية',
        ethics: 'السلوك والمهنية والمنافسة',
        classroom: 'إدارة الحصة والبيداغوجيا',
        retention_penalties: 'تسرب الطلاب والغرامات',
        term_termination: 'المدة وفترة التجربة والإنهاء',
        legal: 'المرجعية القانونية والنزاعات',
        custom: 'بند مخصص إضافي'
      }
    },
    partiesHeader: {
      title: 'أطراف العقد والتمهيد',
      firstPartyTitle: 'الطرف الأول (المؤسسة المشغلة):',
      firstPartyName: 'معهد هارينغتون للتعليم واللغات (مركز هارينغتون للتميز التعليمي)',
      firstPartyAddress: 'حي الإخوة بن يخلف، سيدي بلعباس 22000، الجزائر',
      firstPartyRep: 'ممثلاً بإدارته التنفيذية والأكاديمية',
      secondPartyTitle: 'الطرف الثاني (الأستاذ المتعاقد):',
      preambleTitle: 'تمهيد وتوطئة العقد:',
      preambleText: 'نظراً لرغبة الطرفين المشتركة في التعاون الأكاديمي لتقديم برامج تعليمية وتدريبية ذات معايير دولية رفيعة المستوى، ولما يتمتع به الطرف الثاني من مؤهلات علمية وخبرة تدريسية ورغبة في الالتزام بأهداف المعهد ورسالته التربوية، فقد تلاقت إرادة الطرفين بكامل أهليتهما المعتبرة قانوناً ومهنياً على إبرام هذا العقد وتحديد كافة الالتزامات والحقوق والمسؤوليات وفق البنود التالية:'
    },
    signatures: {
      title: 'التصديق والتوقيعات الرسمية',
      notice: 'يقر الطرفان باطلاعهما على كافة بنود هذا العقد وموافقتهما التامة والملزمة على كل ما ورد فيه دون أي تحفظ.',
      firstPartyLabel: 'عن معهد هارينغتون للتعليم (الطرف الأول)',
      firstPartyTitle: 'الإدارة الأكاديمية والتنفيذية',
      secondPartyLabel: 'الأستاذ(ة) المتعاقد(ة) (الطرف الثاني)',
      secondPartyAcknowledgement: 'قرأت كافة بنود العقد ووافقت عليها والتزم بما جاء فيها',
      signaturePlaceholder: 'التوقيع والختم الرسمي:',
      dateLabel: 'حرر بتاريخ:'
    },
    toasts: {
      savedSuccess: 'تم حفظ وتوثيق عقد الأستاذ بنجاح في السجل الرسمي للمعهد!',
      saveError: 'حدث خطأ أثناء حفظ بيانات العقد.',
      clauseAdded: 'تمت إضافة بند جديد للعقد بنجاح.',
      clauseDeleted: 'تم حذف البند.',
      resetConfirm: 'هل أنت متأكد من استعادة البنود النموذجية الافتراضية؟ سيتم إلغاء أي تعديلات مخصصة.'
    }
  },
  en: {
    modalTitle: 'Professional Teaching & Employment Contract',
    modalSubtitle: 'Harrington House Educational Centre — Sidi Bel Abbès',
    badgeRegistered: '✓ Officially Registered in Database',
    badgeDraft: 'Customizable Contract Draft',
    tabPreview: 'Contract Preview & Print',
    tabEdit: 'Terms & Clauses Customizer',
    tabMeta: 'Parties & Contract Metadata',
    languageSelector: 'Contract Language:',
    actions: {
      print: 'Print Official Contract (A4)',
      save: 'Save & Commit Contract',
      saving: 'Saving...',
      resetClauses: 'Reset to Standard Clauses',
      addClause: 'Add Custom Clause',
      deleteClause: 'Delete Clause',
      moveUp: 'Move Up',
      moveDown: 'Move Down',
      close: 'Close',
      edit: 'Edit Clauses',
      preview: 'Preview Contract'
    },
    metaFields: {
      contractNumber: 'Serial Contract Number',
      teacherName: 'Instructor Full Name (Second Party)',
      teacherNameEn: 'Latin / English Name',
      nationalId: 'National ID / Passport Number',
      phone: 'Phone Number',
      email: 'Email Address',
      specialization: 'Teaching Subject / Specialization',
      hourlyRate: 'Instructional Hourly Rate (DZD)',
      weeklyHours: 'Expected Weekly Hours',
      contractType: 'Contract Nature',
      probationMonths: 'Probation Period (Months)',
      startDate: 'Effective Start Date',
      endDate: 'Contract Expiration Date',
      issueDate: 'Execution / Signing Date',
      status: 'Contract Status',
      notes: 'Additional Special Provisions'
    },
    contractTypes: {
      part_time: 'Part-Time Hourly Instruction',
      full_time: 'Full-Time Contracted Faculty',
      semester: 'Fixed-Term Semester Assignment'
    },
    contractStatus: {
      signed: 'Approved & Signed',
      pending: 'Pending Signature / Under Review',
      draft: 'Initial Draft'
    },
    clauseForm: {
      titleLabel: 'Clause Title:',
      contentLabel: 'Clause Content & Legal Phrasing:',
      categoryLabel: 'Category:',
      newClauseDefaultTitle: 'Supplementary Article: Specific Undertakings',
      newClauseDefaultContent: 'Both parties agree to the following special terms:\n1. ...\n2. ...',
      categories: {
        rights: 'Rights & Remuneration',
        ethics: 'Conduct & Non-Solicitation',
        classroom: 'Classroom & Assessment',
        retention_penalties: 'Student Retention & Penalties',
        term_termination: 'Duration, Probation & Termination',
        legal: 'Governing Law & Disputes',
        custom: 'Custom Supplementary Clause'
      }
    },
    partiesHeader: {
      title: 'Contracting Parties & Preamble',
      firstPartyTitle: 'First Party (Employing Institution):',
      firstPartyName: 'Harrington House Educational Centre',
      firstPartyAddress: 'Hai Ikhwa Benyekhlef, Sidi Bel Abbès 22000, Algeria',
      firstPartyRep: 'Represented by its Academic & Executive Directorate',
      secondPartyTitle: 'Second Party (Contracted Instructor):',
      preambleTitle: 'Contract Preamble:',
      preambleText: 'Whereas both parties share a common vision to deliver world-class educational programmes with uncompromising excellence, and whereas the Second Party possesses the requisite academic qualifications, pedagogical competence, and willingness to uphold the mission and standards of Harrington House, both parties have agreed, in full legal capacity, to execute this Contract governed by the following terms:'
    },
    signatures: {
      title: 'Official Certification & Signatures',
      notice: 'Both parties hereby declare that they have carefully read, fully understood, and unconditionally agreed to all provisions and obligations contained in this Contract.',
      firstPartyLabel: 'For Harrington House Centre (First Party)',
      firstPartyTitle: 'Academic & Executive Directorate',
      secondPartyLabel: 'Contracted Instructor (Second Party)',
      secondPartyAcknowledgement: 'I have read, understood, and accept all terms of this contract without reservation',
      signaturePlaceholder: 'Signature & Official Stamp:',
      dateLabel: 'Executed on:'
    },
    toasts: {
      savedSuccess: 'Contract saved and officially archived in the Institute registry!',
      saveError: 'An error occurred while saving the contract.',
      clauseAdded: 'Custom clause successfully added to the contract.',
      clauseDeleted: 'Clause removed.',
      resetConfirm: 'Are you sure you want to reset to the standard institutional clauses? Any custom edits will be reverted.'
    }
  },
  fr: {
    modalTitle: 'Contrat d’Enseignement et d’Engagement Professionnel',
    modalSubtitle: 'Centre Éducatif Harrington House — Sidi Bel Abbès',
    badgeRegistered: '✓ Enregistré au Registre Officiel',
    badgeDraft: 'Projet de contrat personnalisable',
    tabPreview: 'Aperçu et Impression',
    tabEdit: 'Personnalisation des Clauses',
    tabMeta: 'Parties et Données Générales',
    languageSelector: 'Langue du contrat :',
    actions: {
      print: 'Imprimer le Contrat Officiel (A4)',
      save: 'Enregistrer et Valider le Contrat',
      saving: 'Enregistrement...',
      resetClauses: 'Restaurer les Clauses Standards',
      addClause: 'Ajouter une Clause Personnalisée',
      deleteClause: 'Supprimer la clause',
      moveUp: 'Monter',
      moveDown: 'Descendre',
      close: 'Fermer',
      edit: 'Modifier les clauses',
      preview: 'Aperçu du contrat'
    },
    metaFields: {
      contractNumber: 'Numéro de série du contrat',
      teacherName: 'Nom complet de l’enseignant (Seconde Partie)',
      teacherNameEn: 'Nom en caractères latins',
      nationalId: 'Numéro de CNI ou Passeport',
      phone: 'Numéro de téléphone',
      email: 'Adresse e-mail',
      specialization: 'Matière / Spécialité enseignée',
      hourlyRate: 'Taux horaire pédagogique (DZD)',
      weeklyHours: 'Volume horaire hebdomadaire estimé',
      contractType: 'Nature du contrat',
      probationMonths: 'Période d’essai (en mois)',
      startDate: 'Date de prise d’effet',
      endDate: 'Date d’échéance du contrat',
      issueDate: 'Date d’établissement',
      status: 'Statut du contrat',
      notes: 'Clauses particulières et observations'
    },
    contractTypes: {
      part_time: 'Enseignement vacataire (à l’heure)',
      full_time: 'Enseignant contractuel à plein temps',
      semester: 'Mission semestrielle déterminée'
    },
    contractStatus: {
      signed: 'Approuvé et Signé',
      pending: 'En attente de signature',
      draft: 'Projet préliminaire'
    },
    clauseForm: {
      titleLabel: 'Titre de la clause :',
      contentLabel: 'Texte et formulation juridique de la clause :',
      categoryLabel: 'Catégorie :',
      newClauseDefaultTitle: 'Article Supplémentaire : Dispositions Particulières',
      newClauseDefaultContent: 'Les deux parties conviennent expressément des dispositions suivantes :\n1. ...\n2. ...',
      categories: {
        rights: 'Droits et Rémunération',
        ethics: 'Éthique et Non-Démarchage',
        classroom: 'Gestion de classe et Pédagogie',
        retention_penalties: 'Décrochage et Pénalités financières',
        term_termination: 'Durée, Essai et Résiliation',
        legal: 'Droit applicable et Litiges',
        custom: 'Clause particulière complémentaire'
      }
    },
    partiesHeader: {
      title: 'Parties Contractantes et Préambule',
      firstPartyTitle: 'Première Partie (Établissement Employeur) :',
      firstPartyName: 'Centre Éducatif Harrington House',
      firstPartyAddress: 'Cité Frères Benyekhlef, Sidi Bel Abbès 22000, Algérie',
      firstPartyRep: 'Représenté par sa Direction Académique et Exécutive',
      secondPartyTitle: 'Seconde Partie (Enseignant Contractuel) :',
      preambleTitle: 'Préambule :',
      preambleText: 'Considérant la volonté commune des parties d’unir leurs compétences pour dispenser un enseignement de haut niveau répondant aux normes internationales d’excellence, et attendu que la Seconde Partie dispose des qualifications scientifiques et pédagogiques requises, il a été convenu d’établir le présent contrat régi par les clauses suivantes :'
    },
    signatures: {
      title: 'Validation et Signatures Officielles',
      notice: 'Les deux parties déclarent avoir pris entière connaissance de l’ensemble des stipulations du présent contrat et s’engagent à les respecter sans réserve.',
      firstPartyLabel: 'Pour le Centre Harrington House (Première Partie)',
      firstPartyTitle: 'Direction Académique et Exécutive',
      secondPartyLabel: 'L’Enseignant(e) Contractuel(le) (Seconde Partie)',
      secondPartyAcknowledgement: 'Lu, compris et approuvé l’ensemble des clauses sans réserve',
      signaturePlaceholder: 'Signature et Cachet Officiel :',
      dateLabel: 'Fait le :'
    },
    toasts: {
      savedSuccess: 'Contrat enregistré et archivé avec succès au registre officiel !',
      saveError: 'Une erreur est survenue lors de l’enregistrement du contrat.',
      clauseAdded: 'Nouvelle clause personnalisée ajoutée avec succès.',
      clauseDeleted: 'Clause supprimée.',
      resetConfirm: 'Êtes-vous sûr de vouloir réinitialiser les clauses modèles ? Toutes les modifications personnalisées seront perdues.'
    }
  }
};

/**
 * Interpolate placeholders like {{hourly_rate}}, {{start_date}}, etc. into text.
 */
export function interpolateContractText(text, variables = {}) {
  if (!text) return '';
  let res = text;
  Object.keys(variables).forEach(k => {
    const regex = new RegExp(`\\{\\{${k}\\}\\}`, 'g');
    res = res.replace(regex, variables[k] !== undefined && variables[k] !== null ? variables[k] : '');
  });
  return res;
}
