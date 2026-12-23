-- Insert-only import of currently public portfolio content.

-- Existing CMS rows and translations are never updated or deleted.

-- No feedback, notification, media, or storage records are modified directly.

BEGIN;

SET LOCAL lock_timeout = '5s';

SELECT pg_advisory_xact_lock(hashtext('mias-static-cms-import-v1'));

INSERT INTO public.cms_projects (id, slug, project_type, publication_status, is_featured, show_on_home, sort_order, category, completion_date, live_url, repository_url, technologies)
VALUES
  ('d7428e51-93dd-5d5b-b415-85635e6e3f59', 'kora', 'software_system', 'published', TRUE, FALSE, 0, NULL, NULL, NULL, NULL, ARRAY['Next.js', 'Node.js', 'MongoDB', 'Gemini API', 'Ollama', 'MediaPipe', 'Safe Exam Browser']::text[]),
  ('860aedb9-2585-5281-999f-ee5de8fc97e6', 'dainty-bloom', 'website', 'published', TRUE, FALSE, 1, NULL, NULL, 'https://daintybloome.com', NULL, ARRAY['Next.js', 'Stripe', 'APIs', 'Admin back-office']::text[]),
  ('e6adbfbd-21a7-5424-97a1-62833245fe6e', 'tech-squad', 'website', 'published', TRUE, FALSE, 2, NULL, NULL, 'https://techsquadcameroon.eu.cc', NULL, ARRAY[]::text[]),
  ('79ba4263-932e-5077-9640-a7672c736219', 'bank-in-10mb', 'mobile_application', 'published', TRUE, FALSE, 3, NULL, NULL, NULL, NULL, ARRAY['Android']::text[]),
  ('c09732e9-6545-5cf9-949b-9dbe33137d60', 'enviro-guard', 'collaborative_project', 'published', FALSE, FALSE, 4, NULL, NULL, NULL, NULL, ARRAY[]::text[]),
  ('937827f3-ab29-5350-90d0-f4dd982514a2', 'internify', 'software_system', 'published', FALSE, FALSE, 5, NULL, NULL, NULL, NULL, ARRAY['SQL', 'PostgreSQL']::text[]),
  ('16da2f87-5918-51a6-bc86-fbade3e58730', 'dayra', 'website', 'published', TRUE, FALSE, 6, NULL, NULL, NULL, NULL, ARRAY['MongoDB', 'Express.js', 'React', 'Node.js', 'Supabase']::text[]),
  ('9f2be691-4808-58e8-b938-d3cbe5c906ff', 'personal-projects', 'personal_collection', 'published', FALSE, FALSE, 7, NULL, NULL, NULL, NULL, ARRAY[]::text[])
ON CONFLICT DO NOTHING;

INSERT INTO public.cms_project_translations (project_id, locale, name, platform, status_label, description, details, challenges, solutions, outcomes)
SELECT source.parent_id::uuid, source.locale, source.name, source.platform, source.status_label, source.description, source.details, source.challenges::jsonb, source.solutions::jsonb, source.outcomes::jsonb
FROM (VALUES
  ('d7428e51-93dd-5d5b-b415-85635e6e3f59', 'kora', 'en', 'KORA', 'AI-powered examination management platform', 'Academic project · defended with an Excellent grade', 'An examination-management platform developed as a BTech final-year project, combining structured questions, AI-assisted marking, and MediaPipe-based proctoring.', 'KORA grew from an earlier multiple-choice examination system into an advanced platform for managing structured exams, AI-assisted assessment, and MediaPipe-based examination proctoring. The final-year project was graded Excellent.', '[]', '[]', '[]'),
  ('d7428e51-93dd-5d5b-b415-85635e6e3f59', 'kora', 'fr', 'KORA', 'Plateforme de gestion d''examens alimentée par l''IA', 'Projet académique · présenté avec la mention Excellent', 'Une plateforme de gestion d''examens développée pour le projet de fin d''études BTech, avec questions structurées, correction assistée par l''IA et surveillance MediaPipe.', 'KORA a évolué d''un système d''examens à choix multiples vers une plateforme avancée de gestion des examens structurés, de correction assistée par l''IA et de surveillance MediaPipe. Le projet de fin d''études a obtenu la mention Excellent.', '[]', '[]', '[]'),
  ('d7428e51-93dd-5d5b-b415-85635e6e3f59', 'kora', 'de', 'KORA', 'KI-gestützte Prüfungsverwaltungsplattform', 'Akademisches Projekt · mit der Note Excellent verteidigt', 'Eine Prüfungsverwaltungsplattform als BTech-Abschlussprojekt mit strukturierten Fragen, KI-gestützter Bewertung und MediaPipe-basierter Prüfungsaufsicht.', 'KORA entwickelte sich aus einem früheren Multiple-Choice-Prüfungssystem zu einer fortgeschrittenen Plattform für strukturierte Prüfungen, KI-gestützte Bewertung und MediaPipe-basierte Aufsicht. Das Abschlussprojekt erhielt die Note Excellent.', '[]', '[]', '[]'),
  ('d7428e51-93dd-5d5b-b415-85635e6e3f59', 'kora', 'nl', 'KORA', 'AI-ondersteund platform voor examenbeheer', 'Academisch project · verdedigd met het predicaat Excellent', 'Een platform voor examenbeheer, ontwikkeld als BTech-eindproject, met gestructureerde vragen, AI-ondersteunde beoordeling en proctoring op basis van MediaPipe.', 'KORA groeide van een eerder systeem voor meerkeuze-examens uit tot een geavanceerd platform voor gestructureerde examens, AI-ondersteunde beoordeling en proctoring op basis van MediaPipe. Het eindproject kreeg het predicaat Excellent.', '[]', '[]', '[]'),
  ('d7428e51-93dd-5d5b-b415-85635e6e3f59', 'kora', 'es', 'KORA', 'Plataforma de gestión de exámenes con IA', 'Proyecto académico · defendido con calificación Excellent', 'Plataforma de gestión de exámenes desarrollada como proyecto final de BTech, con preguntas estructuradas, corrección asistida por IA y supervisión basada en MediaPipe.', 'KORA evolucionó de un sistema anterior de preguntas tipo test a una plataforma avanzada de gestión de exámenes estructurados, evaluación asistida por IA y supervisión basada en MediaPipe. El proyecto final obtuvo la calificación Excellent.', '[]', '[]', '[]'),
  ('860aedb9-2585-5281-999f-ee5de8fc97e6', 'dainty-bloom', 'en', 'Dainty Bloom', 'Live e-commerce website', 'Live', 'A live e-commerce project for made-to-order 3D-printed home décor, with product management, custom requests, order tracking, and Stripe payments.', 'Visit the live store to explore Dainty Bloom''s product and ordering experience.', '[]', '[]', '[]'),
  ('860aedb9-2585-5281-999f-ee5de8fc97e6', 'dainty-bloom', 'fr', 'Dainty Bloom', 'Site e-commerce en ligne', 'En ligne', 'Un projet e-commerce en ligne consacré à la décoration intérieure imprimée en 3D sur commande, avec gestion des produits, demandes personnalisées, suivi des commandes et paiements Stripe.', 'Visitez la boutique en ligne pour découvrir les produits et le parcours de commande de Dainty Bloom.', '[]', '[]', '[]'),
  ('860aedb9-2585-5281-999f-ee5de8fc97e6', 'dainty-bloom', 'de', 'Dainty Bloom', 'Live-E-Commerce-Website', 'Online', 'Ein Live-E-Commerce-Projekt für maßgefertigte 3D-gedruckte Wohnaccessoires mit Produktverwaltung, individuellen Anfragen, Bestellverfolgung und Stripe-Zahlungen.', 'Besuche den Live-Shop und entdecke die Produkte und den Bestellablauf von Dainty Bloom.', '[]', '[]', '[]'),
  ('860aedb9-2585-5281-999f-ee5de8fc97e6', 'dainty-bloom', 'nl', 'Dainty Bloom', 'Live e-commercewebsite', 'Live', 'Een live e-commerceproject voor op bestelling gemaakte 3D-geprinte woondecoratie, met productbeheer, maatwerkverzoeken, ordertracking en Stripe-betalingen.', 'Bezoek de live winkel en ontdek de producten en bestelervaring van Dainty Bloom.', '[]', '[]', '[]'),
  ('860aedb9-2585-5281-999f-ee5de8fc97e6', 'dainty-bloom', 'es', 'Dainty Bloom', 'Sitio web de comercio electrónico activo', 'En línea', 'Proyecto de comercio electrónico activo para decoración del hogar impresa en 3D bajo pedido, con gestión de productos, solicitudes personalizadas, seguimiento de pedidos y pagos Stripe.', 'Visita la tienda activa para explorar los productos y la experiencia de compra de Dainty Bloom.', '[]', '[]', '[]'),
  ('e6adbfbd-21a7-5424-97a1-62833245fe6e', 'tech-squad', 'en', 'TechSquad Cameroon', 'Live bilingual company website', 'Live', 'A six-page bilingual company website built and maintained in the role of Technical Division Lead and Co-Founder at TechSquad Cameroon.', 'The live site presents the company in English and French. The wider role includes leading a coding team, contributing project documentation, and shaping early product strategy.', '[]', '[]', '[]'),
  ('e6adbfbd-21a7-5424-97a1-62833245fe6e', 'tech-squad', 'fr', 'TechSquad Cameroon', 'Site d''entreprise bilingue en ligne', 'En ligne', 'Un site d''entreprise bilingue de six pages, créé et maintenu dans le cadre du rôle de responsable de la division technique et cofondatrice de TechSquad Cameroon.', 'Le site présente l''entreprise en anglais et en français. Le rôle comprend aussi la direction de l''équipe de développement, la documentation des projets et la stratégie des premiers produits.', '[]', '[]', '[]'),
  ('e6adbfbd-21a7-5424-97a1-62833245fe6e', 'tech-squad', 'de', 'TechSquad Cameroon', 'Zweisprachige Unternehmenswebsite · live', 'Online', 'Eine sechsseitige zweisprachige Unternehmenswebsite, die in der Rolle als Leiterin der technischen Abteilung und Mitgründerin von TechSquad Cameroon erstellt und betreut wird.', 'Die Live-Website präsentiert das Unternehmen auf Englisch und Französisch. Zur weiteren Rolle gehören Teamleitung, Projektdokumentation und frühe Produktstrategie.', '[]', '[]', '[]'),
  ('e6adbfbd-21a7-5424-97a1-62833245fe6e', 'tech-squad', 'nl', 'TechSquad Cameroon', 'Tweetalige bedrijfswebsite · live', 'Live', 'Een tweetalige bedrijfswebsite van zes pagina''s, gebouwd en onderhouden als hoofd van de technische afdeling en medeoprichter van TechSquad Cameroon.', 'De live website presenteert het bedrijf in het Engels en Frans. De bredere rol omvat teamleiding, projectdocumentatie en strategie voor vroege producten.', '[]', '[]', '[]'),
  ('e6adbfbd-21a7-5424-97a1-62833245fe6e', 'tech-squad', 'es', 'TechSquad Cameroon', 'Sitio web empresarial bilingüe · activo', 'En línea', 'Sitio web empresarial bilingüe de seis páginas, creado y mantenido como responsable de la división técnica y cofundadora de TechSquad Cameroon.', 'El sitio presenta la empresa en inglés y francés. El puesto también incluye liderazgo de equipo, documentación de proyectos y estrategia inicial de productos.', '[]', '[]', '[]'),
  ('79ba4263-932e-5077-9640-a7672c736219', 'bank-in-10mb', 'en', 'Bank in 10MB', 'Android application · offline-first', 'Android app', 'An Android application designed around offline-first use, low data consumption, and a very small application footprint.', 'Bank in 10MB is a mobile application, not a website. Its design direction prioritizes offline-first behavior and keeping the installed application lightweight.', '[]', '[]', '[]'),
  ('79ba4263-932e-5077-9640-a7672c736219', 'bank-in-10mb', 'fr', 'Bank in 10MB', 'Application Android · hors ligne d''abord', 'Application Android', 'Une application Android conçue pour fonctionner hors ligne, consommer peu de données et conserver une très petite taille.', 'Bank in 10MB est une application mobile, et non un site web. Son approche privilégie le fonctionnement hors ligne et une application installée légère.', '[]', '[]', '[]'),
  ('79ba4263-932e-5077-9640-a7672c736219', 'bank-in-10mb', 'de', 'Bank in 10MB', 'Android-Anwendung · offline-first', 'Android-App', 'Eine Android-Anwendung mit Fokus auf Offline-Nutzung, geringem Datenverbrauch und einer sehr kleinen App-Größe.', 'Bank in 10MB ist eine mobile Anwendung und keine Website. Der Ansatz priorisiert Offline-Funktion und eine schlanke installierte Anwendung.', '[]', '[]', '[]'),
  ('79ba4263-932e-5077-9640-a7672c736219', 'bank-in-10mb', 'nl', 'Bank in 10MB', 'Android-applicatie · offline-first', 'Android-app', 'Een Android-applicatie ontworpen voor offline gebruik, weinig dataverbruik en een zeer kleine applicatiegrootte.', 'Bank in 10MB is een mobiele applicatie, geen website. De aanpak geeft prioriteit aan offline gebruik en een lichte installatie.', '[]', '[]', '[]'),
  ('79ba4263-932e-5077-9640-a7672c736219', 'bank-in-10mb', 'es', 'Bank in 10MB', 'Aplicación Android · sin conexión primero', 'Aplicación Android', 'Aplicación Android diseñada para funcionar sin conexión, consumir pocos datos y mantener un tamaño de aplicación muy reducido.', 'Bank in 10MB es una aplicación móvil, no un sitio web. Su enfoque prioriza el uso sin conexión y una instalación ligera.', '[]', '[]', '[]'),
  ('c09732e9-6545-5cf9-949b-9dbe33137d60', 'enviro-guard', 'en', 'Enviro Guard', 'Team-built cholera prediction platform', 'Team project · CAMIHACK 2026', 'A cholera-prediction platform built with a team during CAMIHACK 2026 in Buea in April.', 'The project was developed collaboratively at CAMIHACK 2026 in Buea. No public deployment link is listed.', '[]', '[]', '[]'),
  ('c09732e9-6545-5cf9-949b-9dbe33137d60', 'enviro-guard', 'fr', 'Enviro Guard', 'Plateforme de prédiction du choléra créée en équipe', 'Projet d''équipe · CAMIHACK 2026', 'Une plateforme de prédiction du choléra développée en équipe lors de CAMIHACK 2026 à Buea, en avril.', 'Le projet a été développé en équipe à CAMIHACK 2026 à Buea. Aucun lien de déploiement public n''est indiqué.', '[]', '[]', '[]'),
  ('c09732e9-6545-5cf9-949b-9dbe33137d60', 'enviro-guard', 'de', 'Enviro Guard', 'Im Team entwickelte Cholera-Vorhersageplattform', 'Teamprojekt · CAMIHACK 2026', 'Eine Cholera-Vorhersageplattform, die im April während CAMIHACK 2026 in Buea im Team entwickelt wurde.', 'Das Projekt entstand gemeinsam bei CAMIHACK 2026 in Buea. Es ist kein öffentlicher Deployment-Link angegeben.', '[]', '[]', '[]'),
  ('c09732e9-6545-5cf9-949b-9dbe33137d60', 'enviro-guard', 'nl', 'Enviro Guard', 'Met een team gebouwd platform voor cholerapredictie', 'Teamproject · CAMIHACK 2026', 'Een platform voor cholerapredictie dat in april met een team is gebouwd tijdens CAMIHACK 2026 in Buea.', 'Het project is gezamenlijk ontwikkeld tijdens CAMIHACK 2026 in Buea. Er is geen openbare deploymentlink vermeld.', '[]', '[]', '[]'),
  ('c09732e9-6545-5cf9-949b-9dbe33137d60', 'enviro-guard', 'es', 'Enviro Guard', 'Plataforma de predicción del cólera creada en equipo', 'Proyecto en equipo · CAMIHACK 2026', 'Plataforma de predicción del cólera creada en equipo durante CAMIHACK 2026 en Buea, en abril.', 'El proyecto se desarrolló en equipo durante CAMIHACK 2026 en Buea. No se indica un enlace de despliegue público.', '[]', '[]', '[]'),
  ('937827f3-ab29-5350-90d0-f4dd982514a2', 'internify', 'en', 'Internify', 'Internship-finding system', 'Project work', 'A system designed to help users find internship opportunities, with work involving SQL databases and PostgreSQL.', 'Internify work included relational database experience using SQL and PostgreSQL. No live deployment is listed.', '[]', '[]', '[]'),
  ('937827f3-ab29-5350-90d0-f4dd982514a2', 'internify', 'fr', 'Internify', 'Système de recherche de stages', 'Projet', 'Un système conçu pour aider les utilisateurs à trouver des stages, avec un travail sur les bases de données SQL et PostgreSQL.', 'Le travail sur Internify comprend l''utilisation de bases relationnelles avec SQL et PostgreSQL. Aucun déploiement public n''est indiqué.', '[]', '[]', '[]'),
  ('937827f3-ab29-5350-90d0-f4dd982514a2', 'internify', 'de', 'Internify', 'System zur Praktikumssuche', 'Projektarbeit', 'Ein System, das Nutzerinnen und Nutzern bei der Suche nach Praktika hilft; die Arbeit umfasste SQL-Datenbanken und PostgreSQL.', 'Die Arbeit an Internify umfasste relationale Datenbanken mit SQL und PostgreSQL. Es ist kein Live-Deployment angegeben.', '[]', '[]', '[]'),
  ('937827f3-ab29-5350-90d0-f4dd982514a2', 'internify', 'nl', 'Internify', 'Systeem om stages te vinden', 'Projectwerk', 'Een systeem waarmee gebruikers stages kunnen vinden, met werk aan SQL-databases en PostgreSQL.', 'Aan Internify is gewerkt met relationele databases via SQL en PostgreSQL. Er is geen live deployment vermeld.', '[]', '[]', '[]'),
  ('937827f3-ab29-5350-90d0-f4dd982514a2', 'internify', 'es', 'Internify', 'Sistema para encontrar prácticas', 'Trabajo de proyecto', 'Sistema diseñado para ayudar a encontrar oportunidades de prácticas, con trabajo en bases de datos SQL y PostgreSQL.', 'El trabajo en Internify incluyó bases de datos relacionales con SQL y PostgreSQL. No se indica un despliegue público.', '[]', '[]', '[]'),
  ('16da2f87-5918-51a6-bc86-fbade3e58730', 'dayra', 'en', 'Dayra', 'Habit tracker · MERN with Supabase', 'Project work', 'A habit-tracking application designed to help people build consistency, organize their routines, and monitor personal progress.', 'Built with MongoDB, Express.js, React, Node.js, and Supabase. No public deployment link is listed.', '[]', '[]', '[]'),
  ('16da2f87-5918-51a6-bc86-fbade3e58730', 'dayra', 'fr', 'Dayra', 'Suivi des habitudes · MERN avec Supabase', 'Projet', 'Une application de suivi des habitudes conçue pour aider à développer la régularité, organiser les routines et suivre les progrès personnels.', 'Développée avec MongoDB, Express.js, React, Node.js et Supabase. Aucun lien de déploiement public n''est indiqué.', '[]', '[]', '[]'),
  ('16da2f87-5918-51a6-bc86-fbade3e58730', 'dayra', 'de', 'Dayra', 'Habit-Tracker · MERN mit Supabase', 'Projektarbeit', 'Eine Anwendung zur Gewohnheitsverfolgung, die dabei hilft, Beständigkeit aufzubauen, Routinen zu organisieren und persönliche Fortschritte zu verfolgen.', 'Entwickelt mit MongoDB, Express.js, React, Node.js und Supabase. Es ist kein öffentlicher Deployment-Link angegeben.', '[]', '[]', '[]'),
  ('16da2f87-5918-51a6-bc86-fbade3e58730', 'dayra', 'nl', 'Dayra', 'Gewoontetracker · MERN met Supabase', 'Projectwerk', 'Een applicatie om gewoonten bij te houden en mensen te helpen consistent te blijven, routines te organiseren en persoonlijke voortgang te volgen.', 'Gebouwd met MongoDB, Express.js, React, Node.js en Supabase. Er is geen openbare deploymentlink vermeld.', '[]', '[]', '[]'),
  ('16da2f87-5918-51a6-bc86-fbade3e58730', 'dayra', 'es', 'Dayra', 'Seguimiento de hábitos · MERN con Supabase', 'Trabajo de proyecto', 'Aplicación de seguimiento de hábitos diseñada para ayudar a crear constancia, organizar rutinas y observar el progreso personal.', 'Desarrollada con MongoDB, Express.js, React, Node.js y Supabase. No se indica un enlace de despliegue público.', '[]', '[]', '[]'),
  ('9f2be691-4808-58e8-b938-d3cbe5c906ff', 'personal-projects', 'en', 'Personal projects', 'Independent learning and creative builds', 'Personal projects', 'A collection of practical builds including a Habit Tracker, Enforcer, portfolio sites, a Yango model app, and an African Chop''s demo website.', 'The CV also documents five BTech course-note resources with worked examples and exam sets across Embedded Systems, Digital Signal Processing, Web Design, Virtual Instrumentation, and AI Systems.', '[]', '[]', '[]'),
  ('9f2be691-4808-58e8-b938-d3cbe5c906ff', 'personal-projects', 'fr', 'Projets personnels', 'Projets d''apprentissage et de création', 'Projets personnels', 'Des projets pratiques : Habit Tracker, Enforcer, des sites portfolio, une application modèle Yango et un site de démonstration African Chop''s.', 'Le CV mentionne également cinq documents de cours BTech avec exemples détaillés et séries d''examens en systèmes embarqués, traitement numérique du signal, conception web, instrumentation virtuelle et systèmes d''IA.', '[]', '[]', '[]'),
  ('9f2be691-4808-58e8-b938-d3cbe5c906ff', 'personal-projects', 'de', 'Persönliche Projekte', 'Unabhängige Lern- und Kreativprojekte', 'Persönliche Projekte', 'Praktische Projekte wie Habit Tracker, Enforcer, Portfolio-Websites, eine Yango-Modell-App und eine African-Chop''s-Demowebsite.', 'Der Lebenslauf nennt außerdem fünf BTech-Kursskripte mit Beispielen und Prüfungssätzen zu Embedded Systems, digitaler Signalverarbeitung, Webdesign, virtueller Instrumentierung und KI-Systemen.', '[]', '[]', '[]'),
  ('9f2be691-4808-58e8-b938-d3cbe5c906ff', 'personal-projects', 'nl', 'Persoonlijke projecten', 'Onafhankelijke leer- en creatieve projecten', 'Persoonlijke projecten', 'Praktische projecten zoals Habit Tracker, Enforcer, portfoliowebsites, een Yango-modelapp en een African Chop''s-demowebsite.', 'Het cv beschrijft ook vijf BTech-cursusdocumenten met uitgewerkte voorbeelden en examensets voor Embedded Systems, Digital Signal Processing, Web Design, Virtual Instrumentation en AI Systems.', '[]', '[]', '[]'),
  ('9f2be691-4808-58e8-b938-d3cbe5c906ff', 'personal-projects', 'es', 'Proyectos personales', 'Proyectos independientes de aprendizaje y creación', 'Proyectos personales', 'Proyectos prácticos como Habit Tracker, Enforcer, sitios de portafolio, una aplicación modelo de Yango y un sitio de demostración de African Chop''s.', 'El CV también documenta cinco recursos de asignaturas BTech con ejemplos resueltos y exámenes de Sistemas Embebidos, Procesamiento Digital de Señales, Diseño Web, Instrumentación Virtual y Sistemas de IA.', '[]', '[]', '[]')
) AS source (parent_id, parent_guard, locale, name, platform, status_label, description, details, challenges, solutions, outcomes)
WHERE EXISTS (
  SELECT 1 FROM public.cms_projects parent
  WHERE parent.id = source.parent_id::uuid
    AND parent.slug = source.parent_guard
)
ON CONFLICT DO NOTHING;

INSERT INTO public.cms_services (id, slug, media_asset_id, publication_status, sort_order)
VALUES
  ('ce205bc9-0afb-56f5-9b97-e5f621f6a317', 'web', NULL, 'published', 0),
  ('c182f159-9fc9-5676-8062-2932d6a00cc4', 'mobile', NULL, 'published', 1),
  ('bc72f269-d600-53eb-8861-a4164ba2b929', 'management', NULL, 'published', 2),
  ('5c83825f-bf73-5ec6-9f63-caca7e4149ca', 'uiux', NULL, 'published', 3),
  ('c9a70e09-3f96-5551-a452-8b6c0e54e392', 'graphic', NULL, 'published', 4),
  ('b9a2dd3e-8e29-5aee-9327-9b3ee1a29fe8', 'video', NULL, 'published', 5)
ON CONFLICT DO NOTHING;

INSERT INTO public.cms_service_translations (service_id, locale, title, description, offerings)
SELECT source.parent_id::uuid, source.locale, source.title, source.description, source.offerings::jsonb
FROM (VALUES
  ('ce205bc9-0afb-56f5-9b97-e5f621f6a317', 'web', 'en', 'Web Development', 'Responsive websites and web applications built for clear, useful experiences.', '["Business websites","Portfolio websites","Corporate and institutional websites","E-commerce websites","SaaS platforms","Responsive web applications"]'),
  ('ce205bc9-0afb-56f5-9b97-e5f621f6a317', 'web', 'fr', 'Développement web', 'Des sites et applications adaptés aux écrans pour une expérience claire et utile.', '["Sites d''entreprise","Sites portfolio","Sites institutionnels et d''entreprise","Sites e-commerce","Plateformes SaaS","Applications web adaptées aux écrans"]'),
  ('ce205bc9-0afb-56f5-9b97-e5f621f6a317', 'web', 'de', 'Webentwicklung', 'Responsive Websites und Webanwendungen für klare, nützliche Erlebnisse.', '["Unternehmenswebsites","Portfolio-Websites","Corporate- und Institutionswebsites","E-Commerce-Websites","SaaS-Plattformen","Responsive Webanwendungen"]'),
  ('ce205bc9-0afb-56f5-9b97-e5f621f6a317', 'web', 'nl', 'Webontwikkeling', 'Responsieve websites en webapps voor duidelijke, nuttige ervaringen.', '["Bedrijfswebsites","Portfolio-websites","Corporate en institutionele websites","E-commerce websites","SaaS-platforms","Responsieve webapplicaties"]'),
  ('ce205bc9-0afb-56f5-9b97-e5f621f6a317', 'web', 'es', 'Desarrollo web', 'Sitios y aplicaciones web responsivas para experiencias claras y útiles.', '["Sitios empresariales","Sitios de portfolio","Sitios corporativos e institucionales","Tiendas online","Plataformas SaaS","Aplicaciones web responsivas"]'),
  ('c182f159-9fc9-5676-8062-2932d6a00cc4', 'mobile', 'en', 'Mobile Application Development', 'Connected mobile experiences designed for everyday use and practical workflows.', '["Android applications","Cross-platform mobile applications","Mobile-first experiences","Connected applications with backend services"]'),
  ('c182f159-9fc9-5676-8062-2932d6a00cc4', 'mobile', 'fr', 'Développement d''applications mobiles', 'Des applications mobiles reliées à des services pour un usage quotidien.', '["Applications Android","Applications mobiles multiplateformes","Expériences pensées d''abord pour mobile","Applications reliées à des services serveur"]'),
  ('c182f159-9fc9-5676-8062-2932d6a00cc4', 'mobile', 'de', 'Mobile App-Entwicklung', 'Verbundene Mobile-Erlebnisse für tägliche Nutzung und praktische Abläufe.', '["Android-Anwendungen","Plattformübergreifende Mobile-Apps","Mobile-first-Erlebnisse","Apps mit Backend-Diensten"]'),
  ('c182f159-9fc9-5676-8062-2932d6a00cc4', 'mobile', 'nl', 'Mobiele applicatieontwikkeling', 'Verbonden mobiele ervaringen voor dagelijks gebruik en praktische workflows.', '["Android-applicaties","Cross-platform mobiele applicaties","Mobile-first ervaringen","Apps verbonden met backendservices"]'),
  ('c182f159-9fc9-5676-8062-2932d6a00cc4', 'mobile', 'es', 'Desarrollo de aplicaciones móviles', 'Experiencias móviles conectadas para el uso diario y flujos prácticos.', '["Aplicaciones Android","Aplicaciones móviles multiplataforma","Experiencias mobile-first","Aplicaciones conectadas con servicios backend"]'),
  ('bc72f269-d600-53eb-8861-a4164ba2b929', 'management', 'en', 'Custom Management Systems', 'Purpose-built management tools that organize records, tasks, and daily operations.', '["Hospital management systems","Restaurant management systems","Hotel management systems","Administrative and business management systems","Custom workflow and record-management solutions"]'),
  ('bc72f269-d600-53eb-8861-a4164ba2b929', 'management', 'fr', 'Systèmes de gestion sur mesure', 'Des outils faits pour organiser les dossiers, les tâches et les activités.', '["Systèmes de gestion hospitalière","Systèmes de gestion de restaurant","Systèmes de gestion hôtelière","Systèmes administratifs et de gestion d''entreprise","Solutions personnalisées pour organiser les tâches et les dossiers"]'),
  ('bc72f269-d600-53eb-8861-a4164ba2b929', 'management', 'de', 'Individuelle Verwaltungssysteme', 'Maßgeschneiderte Tools für Daten, Aufgaben und tägliche Abläufe.', '["Krankenhausverwaltungssysteme","Restaurantverwaltungssysteme","Hotelverwaltungssysteme","Administrative und betriebliche Verwaltungssysteme","Individuelle Workflow- und Aktenverwaltung"]'),
  ('bc72f269-d600-53eb-8861-a4164ba2b929', 'management', 'nl', 'Maatwerk managementsystemen', 'Doelgerichte tools voor dossiers, taken en dagelijkse activiteiten.', '["Ziekenhuismanagementsystemen","Restaurantmanagementsystemen","Hotelmanagementsystemen","Administratieve en zakelijke managementsystemen","Maatwerk workflow- en dossieroplossingen"]'),
  ('bc72f269-d600-53eb-8861-a4164ba2b929', 'management', 'es', 'Sistemas de gestión a medida', 'Herramientas específicas para organizar registros, tareas y operaciones.', '["Sistemas de gestión hospitalaria","Sistemas de gestión de restaurantes","Sistemas de gestión hotelera","Sistemas administrativos y de gestión empresarial","Soluciones personalizadas de flujo y gestión de registros"]'),
  ('5c83825f-bf73-5ec6-9f63-caca7e4149ca', 'uiux', 'en', 'UI/UX and Frontend Development', 'Thoughtful interface design and frontend development with accessibility in mind.', '["User interface design","User experience design","Website and application interfaces","Responsive frontend development","Interactive and accessible interfaces"]'),
  ('5c83825f-bf73-5ec6-9f63-caca7e4149ca', 'uiux', 'fr', 'UI/UX et développement frontend', 'Des interfaces soignées et un frontend accessible pour une utilisation simple.', '["Conception d''interfaces utilisateur","Conception d''expérience utilisateur","Interfaces de sites et d''applications","Développement frontend adapté aux écrans","Interfaces interactives et accessibles"]'),
  ('5c83825f-bf73-5ec6-9f63-caca7e4149ca', 'uiux', 'de', 'UI/UX und Frontend-Entwicklung', 'Durchdachte Oberflächen und zugängliches Frontend für klare Nutzung.', '["Benutzeroberflächen-Design","User Experience Design","Website- und App-Oberflächen","Responsive Frontend-Entwicklung","Interaktive und zugängliche Oberflächen"]'),
  ('5c83825f-bf73-5ec6-9f63-caca7e4149ca', 'uiux', 'nl', 'UI/UX en frontendontwikkeling', 'Doordachte interfaces en toegankelijke frontendontwikkeling.', '["Gebruikersinterfaceontwerp","Gebruikerservaringontwerp","Website- en applicatieinterfaces","Responsieve frontendontwikkeling","Interactieve en toegankelijke interfaces"]'),
  ('5c83825f-bf73-5ec6-9f63-caca7e4149ca', 'uiux', 'es', 'UI/UX y desarrollo frontend', 'Interfaces cuidadas y frontend accesible para experiencias claras.', '["Diseño de interfaces de usuario","Diseño de experiencia de usuario","Interfaces web y de aplicaciones","Desarrollo frontend responsive","Interfaces interactivas y accesibles"]'),
  ('c9a70e09-3f96-5551-a452-8b6c0e54e392', 'graphic', 'en', 'Graphic Design', 'Clear, polished visual materials for professional communication and promotion.', '["CV and résumé design","Flyers","Banners","Presentations and PowerPoint design","Promotional and business graphics"]'),
  ('c9a70e09-3f96-5551-a452-8b6c0e54e392', 'graphic', 'fr', 'Design graphique', 'Des visuels clairs et soignés pour communiquer et promouvoir.', '["Conception de CV et de résumés","Flyers","Bannières","Présentations et design PowerPoint","Visuels promotionnels et d''entreprise"]'),
  ('c9a70e09-3f96-5551-a452-8b6c0e54e392', 'graphic', 'de', 'Grafikdesign', 'Klare, professionelle Materialien für Kommunikation und Werbung.', '["Lebenslauf- und CV-Design","Flyer","Banner","Präsentationen und PowerPoint-Design","Werbe- und Unternehmensgrafiken"]'),
  ('c9a70e09-3f96-5551-a452-8b6c0e54e392', 'graphic', 'nl', 'Grafisch ontwerp', 'Duidelijke, verzorgde visuele materialen voor professionele communicatie.', '["CV- en resumeontwerp","Flyers","Banners","Presentaties en PowerPoint-ontwerp","Promotionele en zakelijke graphics"]'),
  ('c9a70e09-3f96-5551-a452-8b6c0e54e392', 'graphic', 'es', 'Diseño gráfico', 'Materiales visuales claros y pulidos para comunicación y promoción.', '["Diseño de CV y currículums","Flyers","Banners","Presentaciones y diseño PowerPoint","Gráficos promocionales y empresariales"]'),
  ('b9a2dd3e-8e29-5aee-9327-9b3ee1a29fe8', 'video', 'en', 'Video Editing', 'Concise, engaging edits for social content, promotions, and presentations.', '["Social media videos","Short-form promotional videos","Reels and similar social content","Basic promotional and presentation edits"]'),
  ('b9a2dd3e-8e29-5aee-9327-9b3ee1a29fe8', 'video', 'fr', 'Montage vidéo', 'Des montages courts et agréables pour les réseaux sociaux et les présentations.', '["Vidéos pour les réseaux sociaux","Vidéos promotionnelles courtes","Reels et contenus sociaux similaires","Montages promotionnels et de présentation"]'),
  ('b9a2dd3e-8e29-5aee-9327-9b3ee1a29fe8', 'video', 'de', 'Videobearbeitung', 'Prägnante, ansprechende Schnitte für Social Media und Präsentationen.', '["Social-Media-Videos","Kurze Werbevideos","Reels und ähnliche Social-Inhalte","Einfache Werbe- und Präsentationsschnitte"]'),
  ('b9a2dd3e-8e29-5aee-9327-9b3ee1a29fe8', 'video', 'nl', 'Videobewerking', 'Korte, aantrekkelijke edits voor social content en presentaties.', '["Social media-video''s","Korte promotievideo''s","Reels en vergelijkbare sociale content","Basis promotionele en presentatie-edits"]'),
  ('b9a2dd3e-8e29-5aee-9327-9b3ee1a29fe8', 'video', 'es', 'Edición de vídeo', 'Ediciones concisas y atractivas para redes sociales y presentaciones.', '["Vídeos para redes sociales","Vídeos promocionales cortos","Reels y contenido social similar","Ediciones básicas promocionales y de presentación"]')
) AS source (parent_id, parent_guard, locale, title, description, offerings)
WHERE EXISTS (
  SELECT 1 FROM public.cms_services parent
  WHERE parent.id = source.parent_id::uuid
    AND parent.slug = source.parent_guard
)
ON CONFLICT DO NOTHING;

INSERT INTO public.cms_skills (id, slug, category, icon_key, proficiency_label, publication_status, sort_order)
VALUES
  ('877baf14-9bcb-5fd3-ae57-8e03f3c51be9', 'frontend-react', 'frontend', 'react', NULL, 'published', 0),
  ('977a47bc-5786-546a-b658-98d815b3348c', 'frontend-next-js', 'frontend', 'nextdotjs', NULL, 'published', 1),
  ('d1237d2c-1595-5b3b-b7a4-de3baa293c0c', 'frontend-html', 'frontend', 'html5', NULL, 'published', 2),
  ('b162bc5c-9a38-5b8c-b4e9-57e5d5ab84b4', 'frontend-css', 'frontend', 'css3', NULL, 'published', 3),
  ('a5de534a-a05f-560b-ac5f-6df265f08647', 'frontend-tailwind-css', 'frontend', 'tailwindcss', NULL, 'published', 4),
  ('230e469f-6a49-5076-9906-29d967d5ea74', 'backend-node-js', 'backend', 'nodedotjs', NULL, 'published', 0),
  ('6771f7bb-68fa-5f99-bffc-8b538cd63210', 'backend-express-js', 'backend', 'express', NULL, 'published', 1),
  ('6a2f4175-efa0-5aa3-8f98-1a8528c6f316', 'backend-rest-apis', 'backend', NULL, NULL, 'published', 2),
  ('2e127122-a3d7-596c-b123-8cd408b3498c', 'database-mongo-db', 'database', 'mongodb', NULL, 'published', 0),
  ('5201f50f-69a3-553f-b548-7b2fa6a27850', 'database-sql', 'database', NULL, NULL, 'published', 1),
  ('8025d5b9-1b44-5d67-a93c-2f5d009f15e5', 'database-postgre-sql', 'database', 'postgresql', NULL, 'published', 2),
  ('df80557d-4b95-5d00-b249-59924cc4bc05', 'programming-java-script', 'programming', 'javascript', NULL, 'published', 0),
  ('eab5798c-e42f-5853-8650-e1d2cf0bffe2', 'programming-type-script', 'programming', 'typescript', NULL, 'published', 1),
  ('ec623601-7971-5a0f-bb0d-28c0eab5be80', 'programming-c', 'programming', 'csharp', NULL, 'published', 2),
  ('d67c8c9c-ed7d-5481-92a1-5322cda6614a', 'integrations-gemini-api', 'integrations', NULL, NULL, 'published', 0),
  ('625a519d-1c62-51f9-9b36-2891200766f5', 'integrations-ollama', 'integrations', 'ollama', NULL, 'published', 1),
  ('67efcf35-c924-5ddb-8847-76f735ae57f5', 'integrations-media-pipe', 'integrations', NULL, NULL, 'published', 2),
  ('1b93c1b4-a6e4-597b-81de-2ff7f3cd93e1', 'integrations-safe-exam-browser', 'integrations', NULL, NULL, 'published', 3),
  ('ea3c17d6-550b-599f-b937-708d7e0fd1c2', 'integrations-stripe', 'integrations', 'stripe', NULL, 'published', 4),
  ('e94c1daf-e60e-5399-ae2f-12b9f7e7b390', 'mobile-flutter', 'mobile', 'flutter', NULL, 'published', 0),
  ('2c354810-9dd6-58f0-9dcd-8d17db202e52', 'design-figma', 'design', 'figma', NULL, 'published', 0),
  ('3d70b1cd-d6c4-5cd0-89e4-64d6083a03ba', 'design-blender', 'design', 'blender', NULL, 'published', 1),
  ('9288fb3b-b556-56aa-be24-906d728aed20', 'design-canva', 'design', 'canva', NULL, 'published', 2),
  ('45407c5c-b734-53d6-830c-ddba35e1b99d', 'design-cap-cut', 'design', NULL, NULL, 'published', 3),
  ('9a920bb2-6656-5cd6-b731-e510dad3a79e', 'tools-click-up', 'tools', NULL, NULL, 'published', 0),
  ('ab29b33d-4a3a-5173-9792-9b98bc5af58b', 'tools-microsoft-word', 'tools', NULL, NULL, 'published', 1),
  ('7b29797d-31f9-5bb7-9bbb-e3f619fc05ec', 'tools-microsoft-excel', 'tools', NULL, NULL, 'published', 2),
  ('3f88254f-bdbc-5750-a570-ab40f2d1b433', 'tools-power-point', 'tools', NULL, NULL, 'published', 3),
  ('ccf6ea43-727a-5152-b9fb-903b65b397f2', 'version-control-git', 'versionControl', 'git', NULL, 'published', 0),
  ('c022231d-182f-5327-9b73-19861b67fae1', 'version-control-git-hub', 'versionControl', 'github', NULL, 'published', 1),
  ('8dafef3b-c728-5cab-9c0b-c4116fd429e1', 'about-ways-leadership-and-team-coordination', 'about-ways', NULL, NULL, 'published', 0),
  ('a7c2657d-4760-5499-a722-37063f5f899a', 'about-ways-collaboration-and-communication', 'about-ways', NULL, NULL, 'published', 1),
  ('38450dc0-1389-5de1-ba8e-bda88b1d640e', 'about-ways-problem-solving-and-analytical-thinking', 'about-ways', NULL, NULL, 'published', 2),
  ('caa00b05-e9b6-557e-9019-310bb4805237', 'about-ways-initiative-adaptability-and-attention-to-detail', 'about-ways', NULL, NULL, 'published', 3),
  ('a172fc65-8e51-59a3-91ba-4b201072d896', 'about-ways-time-management-and-professional-work-ethic', 'about-ways', NULL, NULL, 'published', 4),
  ('0776d122-8926-5f97-878d-5c554b60a172', 'about-design-ui-ux-design-with-figma', 'about-design', NULL, NULL, 'published', 0),
  ('c80f23f2-28ba-5729-8f93-430aa9e8085b', 'about-design-graphic-work-with-canva', 'about-design', NULL, NULL, 'published', 1),
  ('35bdc0c5-f17a-596d-b2d7-4a3ac3c68b4d', 'about-design-3-d-modelling-with-blender', 'about-design', NULL, NULL, 'published', 2),
  ('85c1e113-d7aa-59ea-b6d9-506436c4798c', 'about-design-video-editing-with-cap-cut', 'about-design', NULL, NULL, 'published', 3),
  ('8ecaca3d-e23d-58ab-bd96-15079da83367', 'about-tools-microsoft-word-excel-and-power-point', 'about-tools', NULL, NULL, 'published', 0),
  ('e07baf8e-50d4-58de-8607-ec1abe5cc5fb', 'about-tools-click-up', 'about-tools', NULL, NULL, 'published', 1),
  ('c771cb62-c90a-5b82-ab30-268705d3d30d', 'about-tools-git-and-git-hub', 'about-tools', NULL, NULL, 'published', 2),
  ('759671c1-df9c-5494-96a1-dba5f0b90eeb', 'about-ai-gemini', 'about-ai', NULL, NULL, 'published', 0),
  ('0901bcfd-1c1a-59be-9844-2baa041ef04d', 'about-ai-ollama', 'about-ai', 'ollama', NULL, 'published', 1),
  ('efd89e2f-6ed8-5e01-b149-1794c9a7bb69', 'about-languages-english-proficient', 'about-languages', NULL, NULL, 'published', 0),
  ('7b5bc7cd-b914-5618-9193-434f37caccb1', 'about-languages-french-basic', 'about-languages', NULL, NULL, 'published', 1)
ON CONFLICT DO NOTHING;

INSERT INTO public.cms_skill_translations (skill_id, locale, name, description)
SELECT source.parent_id::uuid, source.locale, source.name, source.description
FROM (VALUES
  ('877baf14-9bcb-5fd3-ae57-8e03f3c51be9', 'frontend-react', 'en', 'React', ''),
  ('877baf14-9bcb-5fd3-ae57-8e03f3c51be9', 'frontend-react', 'fr', 'React', ''),
  ('877baf14-9bcb-5fd3-ae57-8e03f3c51be9', 'frontend-react', 'de', 'React', ''),
  ('877baf14-9bcb-5fd3-ae57-8e03f3c51be9', 'frontend-react', 'nl', 'React', ''),
  ('877baf14-9bcb-5fd3-ae57-8e03f3c51be9', 'frontend-react', 'es', 'React', ''),
  ('977a47bc-5786-546a-b658-98d815b3348c', 'frontend-next-js', 'en', 'Next.js', ''),
  ('977a47bc-5786-546a-b658-98d815b3348c', 'frontend-next-js', 'fr', 'Next.js', ''),
  ('977a47bc-5786-546a-b658-98d815b3348c', 'frontend-next-js', 'de', 'Next.js', ''),
  ('977a47bc-5786-546a-b658-98d815b3348c', 'frontend-next-js', 'nl', 'Next.js', ''),
  ('977a47bc-5786-546a-b658-98d815b3348c', 'frontend-next-js', 'es', 'Next.js', ''),
  ('d1237d2c-1595-5b3b-b7a4-de3baa293c0c', 'frontend-html', 'en', 'HTML', ''),
  ('d1237d2c-1595-5b3b-b7a4-de3baa293c0c', 'frontend-html', 'fr', 'HTML', ''),
  ('d1237d2c-1595-5b3b-b7a4-de3baa293c0c', 'frontend-html', 'de', 'HTML', ''),
  ('d1237d2c-1595-5b3b-b7a4-de3baa293c0c', 'frontend-html', 'nl', 'HTML', ''),
  ('d1237d2c-1595-5b3b-b7a4-de3baa293c0c', 'frontend-html', 'es', 'HTML', ''),
  ('b162bc5c-9a38-5b8c-b4e9-57e5d5ab84b4', 'frontend-css', 'en', 'CSS', ''),
  ('b162bc5c-9a38-5b8c-b4e9-57e5d5ab84b4', 'frontend-css', 'fr', 'CSS', ''),
  ('b162bc5c-9a38-5b8c-b4e9-57e5d5ab84b4', 'frontend-css', 'de', 'CSS', ''),
  ('b162bc5c-9a38-5b8c-b4e9-57e5d5ab84b4', 'frontend-css', 'nl', 'CSS', ''),
  ('b162bc5c-9a38-5b8c-b4e9-57e5d5ab84b4', 'frontend-css', 'es', 'CSS', ''),
  ('a5de534a-a05f-560b-ac5f-6df265f08647', 'frontend-tailwind-css', 'en', 'Tailwind CSS', ''),
  ('a5de534a-a05f-560b-ac5f-6df265f08647', 'frontend-tailwind-css', 'fr', 'Tailwind CSS', ''),
  ('a5de534a-a05f-560b-ac5f-6df265f08647', 'frontend-tailwind-css', 'de', 'Tailwind CSS', ''),
  ('a5de534a-a05f-560b-ac5f-6df265f08647', 'frontend-tailwind-css', 'nl', 'Tailwind CSS', ''),
  ('a5de534a-a05f-560b-ac5f-6df265f08647', 'frontend-tailwind-css', 'es', 'Tailwind CSS', ''),
  ('230e469f-6a49-5076-9906-29d967d5ea74', 'backend-node-js', 'en', 'Node.js', ''),
  ('230e469f-6a49-5076-9906-29d967d5ea74', 'backend-node-js', 'fr', 'Node.js', ''),
  ('230e469f-6a49-5076-9906-29d967d5ea74', 'backend-node-js', 'de', 'Node.js', ''),
  ('230e469f-6a49-5076-9906-29d967d5ea74', 'backend-node-js', 'nl', 'Node.js', ''),
  ('230e469f-6a49-5076-9906-29d967d5ea74', 'backend-node-js', 'es', 'Node.js', ''),
  ('6771f7bb-68fa-5f99-bffc-8b538cd63210', 'backend-express-js', 'en', 'Express.js', ''),
  ('6771f7bb-68fa-5f99-bffc-8b538cd63210', 'backend-express-js', 'fr', 'Express.js', ''),
  ('6771f7bb-68fa-5f99-bffc-8b538cd63210', 'backend-express-js', 'de', 'Express.js', ''),
  ('6771f7bb-68fa-5f99-bffc-8b538cd63210', 'backend-express-js', 'nl', 'Express.js', ''),
  ('6771f7bb-68fa-5f99-bffc-8b538cd63210', 'backend-express-js', 'es', 'Express.js', ''),
  ('6a2f4175-efa0-5aa3-8f98-1a8528c6f316', 'backend-rest-apis', 'en', 'REST APIs', ''),
  ('6a2f4175-efa0-5aa3-8f98-1a8528c6f316', 'backend-rest-apis', 'fr', 'REST APIs', ''),
  ('6a2f4175-efa0-5aa3-8f98-1a8528c6f316', 'backend-rest-apis', 'de', 'REST APIs', ''),
  ('6a2f4175-efa0-5aa3-8f98-1a8528c6f316', 'backend-rest-apis', 'nl', 'REST APIs', ''),
  ('6a2f4175-efa0-5aa3-8f98-1a8528c6f316', 'backend-rest-apis', 'es', 'REST APIs', ''),
  ('2e127122-a3d7-596c-b123-8cd408b3498c', 'database-mongo-db', 'en', 'MongoDB', ''),
  ('2e127122-a3d7-596c-b123-8cd408b3498c', 'database-mongo-db', 'fr', 'MongoDB', ''),
  ('2e127122-a3d7-596c-b123-8cd408b3498c', 'database-mongo-db', 'de', 'MongoDB', ''),
  ('2e127122-a3d7-596c-b123-8cd408b3498c', 'database-mongo-db', 'nl', 'MongoDB', ''),
  ('2e127122-a3d7-596c-b123-8cd408b3498c', 'database-mongo-db', 'es', 'MongoDB', ''),
  ('5201f50f-69a3-553f-b548-7b2fa6a27850', 'database-sql', 'en', 'SQL', ''),
  ('5201f50f-69a3-553f-b548-7b2fa6a27850', 'database-sql', 'fr', 'SQL', ''),
  ('5201f50f-69a3-553f-b548-7b2fa6a27850', 'database-sql', 'de', 'SQL', ''),
  ('5201f50f-69a3-553f-b548-7b2fa6a27850', 'database-sql', 'nl', 'SQL', ''),
  ('5201f50f-69a3-553f-b548-7b2fa6a27850', 'database-sql', 'es', 'SQL', ''),
  ('8025d5b9-1b44-5d67-a93c-2f5d009f15e5', 'database-postgre-sql', 'en', 'PostgreSQL', ''),
  ('8025d5b9-1b44-5d67-a93c-2f5d009f15e5', 'database-postgre-sql', 'fr', 'PostgreSQL', ''),
  ('8025d5b9-1b44-5d67-a93c-2f5d009f15e5', 'database-postgre-sql', 'de', 'PostgreSQL', ''),
  ('8025d5b9-1b44-5d67-a93c-2f5d009f15e5', 'database-postgre-sql', 'nl', 'PostgreSQL', ''),
  ('8025d5b9-1b44-5d67-a93c-2f5d009f15e5', 'database-postgre-sql', 'es', 'PostgreSQL', ''),
  ('df80557d-4b95-5d00-b249-59924cc4bc05', 'programming-java-script', 'en', 'JavaScript', ''),
  ('df80557d-4b95-5d00-b249-59924cc4bc05', 'programming-java-script', 'fr', 'JavaScript', ''),
  ('df80557d-4b95-5d00-b249-59924cc4bc05', 'programming-java-script', 'de', 'JavaScript', ''),
  ('df80557d-4b95-5d00-b249-59924cc4bc05', 'programming-java-script', 'nl', 'JavaScript', ''),
  ('df80557d-4b95-5d00-b249-59924cc4bc05', 'programming-java-script', 'es', 'JavaScript', ''),
  ('eab5798c-e42f-5853-8650-e1d2cf0bffe2', 'programming-type-script', 'en', 'TypeScript', ''),
  ('eab5798c-e42f-5853-8650-e1d2cf0bffe2', 'programming-type-script', 'fr', 'TypeScript', ''),
  ('eab5798c-e42f-5853-8650-e1d2cf0bffe2', 'programming-type-script', 'de', 'TypeScript', ''),
  ('eab5798c-e42f-5853-8650-e1d2cf0bffe2', 'programming-type-script', 'nl', 'TypeScript', ''),
  ('eab5798c-e42f-5853-8650-e1d2cf0bffe2', 'programming-type-script', 'es', 'TypeScript', ''),
  ('ec623601-7971-5a0f-bb0d-28c0eab5be80', 'programming-c', 'en', 'C#', ''),
  ('ec623601-7971-5a0f-bb0d-28c0eab5be80', 'programming-c', 'fr', 'C#', ''),
  ('ec623601-7971-5a0f-bb0d-28c0eab5be80', 'programming-c', 'de', 'C#', ''),
  ('ec623601-7971-5a0f-bb0d-28c0eab5be80', 'programming-c', 'nl', 'C#', ''),
  ('ec623601-7971-5a0f-bb0d-28c0eab5be80', 'programming-c', 'es', 'C#', ''),
  ('d67c8c9c-ed7d-5481-92a1-5322cda6614a', 'integrations-gemini-api', 'en', 'Gemini API', ''),
  ('d67c8c9c-ed7d-5481-92a1-5322cda6614a', 'integrations-gemini-api', 'fr', 'Gemini API', ''),
  ('d67c8c9c-ed7d-5481-92a1-5322cda6614a', 'integrations-gemini-api', 'de', 'Gemini API', ''),
  ('d67c8c9c-ed7d-5481-92a1-5322cda6614a', 'integrations-gemini-api', 'nl', 'Gemini API', ''),
  ('d67c8c9c-ed7d-5481-92a1-5322cda6614a', 'integrations-gemini-api', 'es', 'Gemini API', ''),
  ('625a519d-1c62-51f9-9b36-2891200766f5', 'integrations-ollama', 'en', 'Ollama', ''),
  ('625a519d-1c62-51f9-9b36-2891200766f5', 'integrations-ollama', 'fr', 'Ollama', ''),
  ('625a519d-1c62-51f9-9b36-2891200766f5', 'integrations-ollama', 'de', 'Ollama', ''),
  ('625a519d-1c62-51f9-9b36-2891200766f5', 'integrations-ollama', 'nl', 'Ollama', ''),
  ('625a519d-1c62-51f9-9b36-2891200766f5', 'integrations-ollama', 'es', 'Ollama', ''),
  ('67efcf35-c924-5ddb-8847-76f735ae57f5', 'integrations-media-pipe', 'en', 'MediaPipe', ''),
  ('67efcf35-c924-5ddb-8847-76f735ae57f5', 'integrations-media-pipe', 'fr', 'MediaPipe', ''),
  ('67efcf35-c924-5ddb-8847-76f735ae57f5', 'integrations-media-pipe', 'de', 'MediaPipe', ''),
  ('67efcf35-c924-5ddb-8847-76f735ae57f5', 'integrations-media-pipe', 'nl', 'MediaPipe', ''),
  ('67efcf35-c924-5ddb-8847-76f735ae57f5', 'integrations-media-pipe', 'es', 'MediaPipe', ''),
  ('1b93c1b4-a6e4-597b-81de-2ff7f3cd93e1', 'integrations-safe-exam-browser', 'en', 'Safe Exam Browser', ''),
  ('1b93c1b4-a6e4-597b-81de-2ff7f3cd93e1', 'integrations-safe-exam-browser', 'fr', 'Safe Exam Browser', ''),
  ('1b93c1b4-a6e4-597b-81de-2ff7f3cd93e1', 'integrations-safe-exam-browser', 'de', 'Safe Exam Browser', ''),
  ('1b93c1b4-a6e4-597b-81de-2ff7f3cd93e1', 'integrations-safe-exam-browser', 'nl', 'Safe Exam Browser', ''),
  ('1b93c1b4-a6e4-597b-81de-2ff7f3cd93e1', 'integrations-safe-exam-browser', 'es', 'Safe Exam Browser', ''),
  ('ea3c17d6-550b-599f-b937-708d7e0fd1c2', 'integrations-stripe', 'en', 'Stripe', ''),
  ('ea3c17d6-550b-599f-b937-708d7e0fd1c2', 'integrations-stripe', 'fr', 'Stripe', ''),
  ('ea3c17d6-550b-599f-b937-708d7e0fd1c2', 'integrations-stripe', 'de', 'Stripe', ''),
  ('ea3c17d6-550b-599f-b937-708d7e0fd1c2', 'integrations-stripe', 'nl', 'Stripe', ''),
  ('ea3c17d6-550b-599f-b937-708d7e0fd1c2', 'integrations-stripe', 'es', 'Stripe', ''),
  ('e94c1daf-e60e-5399-ae2f-12b9f7e7b390', 'mobile-flutter', 'en', 'Flutter', ''),
  ('e94c1daf-e60e-5399-ae2f-12b9f7e7b390', 'mobile-flutter', 'fr', 'Flutter', ''),
  ('e94c1daf-e60e-5399-ae2f-12b9f7e7b390', 'mobile-flutter', 'de', 'Flutter', ''),
  ('e94c1daf-e60e-5399-ae2f-12b9f7e7b390', 'mobile-flutter', 'nl', 'Flutter', ''),
  ('e94c1daf-e60e-5399-ae2f-12b9f7e7b390', 'mobile-flutter', 'es', 'Flutter', ''),
  ('2c354810-9dd6-58f0-9dcd-8d17db202e52', 'design-figma', 'en', 'Figma', ''),
  ('2c354810-9dd6-58f0-9dcd-8d17db202e52', 'design-figma', 'fr', 'Figma', ''),
  ('2c354810-9dd6-58f0-9dcd-8d17db202e52', 'design-figma', 'de', 'Figma', ''),
  ('2c354810-9dd6-58f0-9dcd-8d17db202e52', 'design-figma', 'nl', 'Figma', ''),
  ('2c354810-9dd6-58f0-9dcd-8d17db202e52', 'design-figma', 'es', 'Figma', ''),
  ('3d70b1cd-d6c4-5cd0-89e4-64d6083a03ba', 'design-blender', 'en', 'Blender', ''),
  ('3d70b1cd-d6c4-5cd0-89e4-64d6083a03ba', 'design-blender', 'fr', 'Blender', ''),
  ('3d70b1cd-d6c4-5cd0-89e4-64d6083a03ba', 'design-blender', 'de', 'Blender', ''),
  ('3d70b1cd-d6c4-5cd0-89e4-64d6083a03ba', 'design-blender', 'nl', 'Blender', ''),
  ('3d70b1cd-d6c4-5cd0-89e4-64d6083a03ba', 'design-blender', 'es', 'Blender', ''),
  ('9288fb3b-b556-56aa-be24-906d728aed20', 'design-canva', 'en', 'Canva', ''),
  ('9288fb3b-b556-56aa-be24-906d728aed20', 'design-canva', 'fr', 'Canva', ''),
  ('9288fb3b-b556-56aa-be24-906d728aed20', 'design-canva', 'de', 'Canva', ''),
  ('9288fb3b-b556-56aa-be24-906d728aed20', 'design-canva', 'nl', 'Canva', ''),
  ('9288fb3b-b556-56aa-be24-906d728aed20', 'design-canva', 'es', 'Canva', ''),
  ('45407c5c-b734-53d6-830c-ddba35e1b99d', 'design-cap-cut', 'en', 'CapCut', ''),
  ('45407c5c-b734-53d6-830c-ddba35e1b99d', 'design-cap-cut', 'fr', 'CapCut', ''),
  ('45407c5c-b734-53d6-830c-ddba35e1b99d', 'design-cap-cut', 'de', 'CapCut', ''),
  ('45407c5c-b734-53d6-830c-ddba35e1b99d', 'design-cap-cut', 'nl', 'CapCut', ''),
  ('45407c5c-b734-53d6-830c-ddba35e1b99d', 'design-cap-cut', 'es', 'CapCut', ''),
  ('9a920bb2-6656-5cd6-b731-e510dad3a79e', 'tools-click-up', 'en', 'ClickUp', ''),
  ('9a920bb2-6656-5cd6-b731-e510dad3a79e', 'tools-click-up', 'fr', 'ClickUp', ''),
  ('9a920bb2-6656-5cd6-b731-e510dad3a79e', 'tools-click-up', 'de', 'ClickUp', ''),
  ('9a920bb2-6656-5cd6-b731-e510dad3a79e', 'tools-click-up', 'nl', 'ClickUp', ''),
  ('9a920bb2-6656-5cd6-b731-e510dad3a79e', 'tools-click-up', 'es', 'ClickUp', ''),
  ('ab29b33d-4a3a-5173-9792-9b98bc5af58b', 'tools-microsoft-word', 'en', 'Microsoft Word', ''),
  ('ab29b33d-4a3a-5173-9792-9b98bc5af58b', 'tools-microsoft-word', 'fr', 'Microsoft Word', ''),
  ('ab29b33d-4a3a-5173-9792-9b98bc5af58b', 'tools-microsoft-word', 'de', 'Microsoft Word', ''),
  ('ab29b33d-4a3a-5173-9792-9b98bc5af58b', 'tools-microsoft-word', 'nl', 'Microsoft Word', ''),
  ('ab29b33d-4a3a-5173-9792-9b98bc5af58b', 'tools-microsoft-word', 'es', 'Microsoft Word', ''),
  ('7b29797d-31f9-5bb7-9bbb-e3f619fc05ec', 'tools-microsoft-excel', 'en', 'Microsoft Excel', ''),
  ('7b29797d-31f9-5bb7-9bbb-e3f619fc05ec', 'tools-microsoft-excel', 'fr', 'Microsoft Excel', ''),
  ('7b29797d-31f9-5bb7-9bbb-e3f619fc05ec', 'tools-microsoft-excel', 'de', 'Microsoft Excel', ''),
  ('7b29797d-31f9-5bb7-9bbb-e3f619fc05ec', 'tools-microsoft-excel', 'nl', 'Microsoft Excel', ''),
  ('7b29797d-31f9-5bb7-9bbb-e3f619fc05ec', 'tools-microsoft-excel', 'es', 'Microsoft Excel', ''),
  ('3f88254f-bdbc-5750-a570-ab40f2d1b433', 'tools-power-point', 'en', 'PowerPoint', ''),
  ('3f88254f-bdbc-5750-a570-ab40f2d1b433', 'tools-power-point', 'fr', 'PowerPoint', ''),
  ('3f88254f-bdbc-5750-a570-ab40f2d1b433', 'tools-power-point', 'de', 'PowerPoint', ''),
  ('3f88254f-bdbc-5750-a570-ab40f2d1b433', 'tools-power-point', 'nl', 'PowerPoint', ''),
  ('3f88254f-bdbc-5750-a570-ab40f2d1b433', 'tools-power-point', 'es', 'PowerPoint', ''),
  ('ccf6ea43-727a-5152-b9fb-903b65b397f2', 'version-control-git', 'en', 'Git', ''),
  ('ccf6ea43-727a-5152-b9fb-903b65b397f2', 'version-control-git', 'fr', 'Git', ''),
  ('ccf6ea43-727a-5152-b9fb-903b65b397f2', 'version-control-git', 'de', 'Git', ''),
  ('ccf6ea43-727a-5152-b9fb-903b65b397f2', 'version-control-git', 'nl', 'Git', ''),
  ('ccf6ea43-727a-5152-b9fb-903b65b397f2', 'version-control-git', 'es', 'Git', ''),
  ('c022231d-182f-5327-9b73-19861b67fae1', 'version-control-git-hub', 'en', 'GitHub', ''),
  ('c022231d-182f-5327-9b73-19861b67fae1', 'version-control-git-hub', 'fr', 'GitHub', ''),
  ('c022231d-182f-5327-9b73-19861b67fae1', 'version-control-git-hub', 'de', 'GitHub', ''),
  ('c022231d-182f-5327-9b73-19861b67fae1', 'version-control-git-hub', 'nl', 'GitHub', ''),
  ('c022231d-182f-5327-9b73-19861b67fae1', 'version-control-git-hub', 'es', 'GitHub', ''),
  ('8dafef3b-c728-5cab-9c0b-c4116fd429e1', 'about-ways-leadership-and-team-coordination', 'en', 'Leadership and team coordination', ''),
  ('8dafef3b-c728-5cab-9c0b-c4116fd429e1', 'about-ways-leadership-and-team-coordination', 'fr', 'Leadership et coordination d''équipe', ''),
  ('8dafef3b-c728-5cab-9c0b-c4116fd429e1', 'about-ways-leadership-and-team-coordination', 'de', 'Führung und Teamkoordination', ''),
  ('8dafef3b-c728-5cab-9c0b-c4116fd429e1', 'about-ways-leadership-and-team-coordination', 'nl', 'Leiderschap en teamcoördinatie', ''),
  ('8dafef3b-c728-5cab-9c0b-c4116fd429e1', 'about-ways-leadership-and-team-coordination', 'es', 'Liderazgo y coordinación de equipos', ''),
  ('a7c2657d-4760-5499-a722-37063f5f899a', 'about-ways-collaboration-and-communication', 'en', 'Collaboration and communication', ''),
  ('a7c2657d-4760-5499-a722-37063f5f899a', 'about-ways-collaboration-and-communication', 'fr', 'Collaboration et communication', ''),
  ('a7c2657d-4760-5499-a722-37063f5f899a', 'about-ways-collaboration-and-communication', 'de', 'Zusammenarbeit und Kommunikation', ''),
  ('a7c2657d-4760-5499-a722-37063f5f899a', 'about-ways-collaboration-and-communication', 'nl', 'Samenwerking en communicatie', ''),
  ('a7c2657d-4760-5499-a722-37063f5f899a', 'about-ways-collaboration-and-communication', 'es', 'Colaboración y comunicación', ''),
  ('38450dc0-1389-5de1-ba8e-bda88b1d640e', 'about-ways-problem-solving-and-analytical-thinking', 'en', 'Problem-solving and analytical thinking', ''),
  ('38450dc0-1389-5de1-ba8e-bda88b1d640e', 'about-ways-problem-solving-and-analytical-thinking', 'fr', 'Résolution de problèmes et esprit d''analyse', ''),
  ('38450dc0-1389-5de1-ba8e-bda88b1d640e', 'about-ways-problem-solving-and-analytical-thinking', 'de', 'Problemlösung und analytisches Denken', ''),
  ('38450dc0-1389-5de1-ba8e-bda88b1d640e', 'about-ways-problem-solving-and-analytical-thinking', 'nl', 'Probleemoplossing en analytisch denken', ''),
  ('38450dc0-1389-5de1-ba8e-bda88b1d640e', 'about-ways-problem-solving-and-analytical-thinking', 'es', 'Resolución de problemas y pensamiento analítico', ''),
  ('caa00b05-e9b6-557e-9019-310bb4805237', 'about-ways-initiative-adaptability-and-attention-to-detail', 'en', 'Initiative, adaptability, and attention to detail', ''),
  ('caa00b05-e9b6-557e-9019-310bb4805237', 'about-ways-initiative-adaptability-and-attention-to-detail', 'fr', 'Initiative, adaptabilité et attention aux détails', ''),
  ('caa00b05-e9b6-557e-9019-310bb4805237', 'about-ways-initiative-adaptability-and-attention-to-detail', 'de', 'Eigeninitiative, Anpassungsfähigkeit und Genauigkeit', ''),
  ('caa00b05-e9b6-557e-9019-310bb4805237', 'about-ways-initiative-adaptability-and-attention-to-detail', 'nl', 'Initiatief, aanpassingsvermogen en oog voor detail', ''),
  ('caa00b05-e9b6-557e-9019-310bb4805237', 'about-ways-initiative-adaptability-and-attention-to-detail', 'es', 'Iniciativa, adaptabilidad y atención al detalle', ''),
  ('a172fc65-8e51-59a3-91ba-4b201072d896', 'about-ways-time-management-and-professional-work-ethic', 'en', 'Time management and professional work ethic', ''),
  ('a172fc65-8e51-59a3-91ba-4b201072d896', 'about-ways-time-management-and-professional-work-ethic', 'fr', 'Gestion du temps et éthique professionnelle', ''),
  ('a172fc65-8e51-59a3-91ba-4b201072d896', 'about-ways-time-management-and-professional-work-ethic', 'de', 'Zeitmanagement und professionelle Arbeitsethik', ''),
  ('a172fc65-8e51-59a3-91ba-4b201072d896', 'about-ways-time-management-and-professional-work-ethic', 'nl', 'Timemanagement en professionele werkethiek', ''),
  ('a172fc65-8e51-59a3-91ba-4b201072d896', 'about-ways-time-management-and-professional-work-ethic', 'es', 'Gestión del tiempo y ética profesional', ''),
  ('0776d122-8926-5f97-878d-5c554b60a172', 'about-design-ui-ux-design-with-figma', 'en', 'UI/UX design with Figma', ''),
  ('0776d122-8926-5f97-878d-5c554b60a172', 'about-design-ui-ux-design-with-figma', 'fr', 'Design UI/UX avec Figma', ''),
  ('0776d122-8926-5f97-878d-5c554b60a172', 'about-design-ui-ux-design-with-figma', 'de', 'UI/UX-Design mit Figma', ''),
  ('0776d122-8926-5f97-878d-5c554b60a172', 'about-design-ui-ux-design-with-figma', 'nl', 'UI/UX-ontwerp met Figma', ''),
  ('0776d122-8926-5f97-878d-5c554b60a172', 'about-design-ui-ux-design-with-figma', 'es', 'Diseño UI/UX con Figma', ''),
  ('c80f23f2-28ba-5729-8f93-430aa9e8085b', 'about-design-graphic-work-with-canva', 'en', 'Graphic work with Canva', ''),
  ('c80f23f2-28ba-5729-8f93-430aa9e8085b', 'about-design-graphic-work-with-canva', 'fr', 'Design graphique avec Canva', ''),
  ('c80f23f2-28ba-5729-8f93-430aa9e8085b', 'about-design-graphic-work-with-canva', 'de', 'Grafikdesign mit Canva', ''),
  ('c80f23f2-28ba-5729-8f93-430aa9e8085b', 'about-design-graphic-work-with-canva', 'nl', 'Grafisch ontwerp met Canva', ''),
  ('c80f23f2-28ba-5729-8f93-430aa9e8085b', 'about-design-graphic-work-with-canva', 'es', 'Diseño gráfico con Canva', ''),
  ('35bdc0c5-f17a-596d-b2d7-4a3ac3c68b4d', 'about-design-3-d-modelling-with-blender', 'en', '3D modelling with Blender', ''),
  ('35bdc0c5-f17a-596d-b2d7-4a3ac3c68b4d', 'about-design-3-d-modelling-with-blender', 'fr', 'Modélisation 3D avec Blender', ''),
  ('35bdc0c5-f17a-596d-b2d7-4a3ac3c68b4d', 'about-design-3-d-modelling-with-blender', 'de', '3D-Modellierung mit Blender', ''),
  ('35bdc0c5-f17a-596d-b2d7-4a3ac3c68b4d', 'about-design-3-d-modelling-with-blender', 'nl', '3D-modellering met Blender', ''),
  ('35bdc0c5-f17a-596d-b2d7-4a3ac3c68b4d', 'about-design-3-d-modelling-with-blender', 'es', 'Modelado 3D con Blender', ''),
  ('85c1e113-d7aa-59ea-b6d9-506436c4798c', 'about-design-video-editing-with-cap-cut', 'en', 'Video editing with CapCut', ''),
  ('85c1e113-d7aa-59ea-b6d9-506436c4798c', 'about-design-video-editing-with-cap-cut', 'fr', 'Montage vidéo avec CapCut', ''),
  ('85c1e113-d7aa-59ea-b6d9-506436c4798c', 'about-design-video-editing-with-cap-cut', 'de', 'Videoschnitt mit CapCut', ''),
  ('85c1e113-d7aa-59ea-b6d9-506436c4798c', 'about-design-video-editing-with-cap-cut', 'nl', 'Videobewerking met CapCut', ''),
  ('85c1e113-d7aa-59ea-b6d9-506436c4798c', 'about-design-video-editing-with-cap-cut', 'es', 'Edición de vídeo con CapCut', ''),
  ('8ecaca3d-e23d-58ab-bd96-15079da83367', 'about-tools-microsoft-word-excel-and-power-point', 'en', 'Microsoft Word, Excel, and PowerPoint', ''),
  ('8ecaca3d-e23d-58ab-bd96-15079da83367', 'about-tools-microsoft-word-excel-and-power-point', 'fr', 'Microsoft Word, Excel et PowerPoint', ''),
  ('8ecaca3d-e23d-58ab-bd96-15079da83367', 'about-tools-microsoft-word-excel-and-power-point', 'de', 'Microsoft Word, Excel und PowerPoint', ''),
  ('8ecaca3d-e23d-58ab-bd96-15079da83367', 'about-tools-microsoft-word-excel-and-power-point', 'nl', 'Microsoft Word, Excel en PowerPoint', ''),
  ('8ecaca3d-e23d-58ab-bd96-15079da83367', 'about-tools-microsoft-word-excel-and-power-point', 'es', 'Microsoft Word, Excel y PowerPoint', ''),
  ('e07baf8e-50d4-58de-8607-ec1abe5cc5fb', 'about-tools-click-up', 'en', 'ClickUp', ''),
  ('e07baf8e-50d4-58de-8607-ec1abe5cc5fb', 'about-tools-click-up', 'fr', 'ClickUp', ''),
  ('e07baf8e-50d4-58de-8607-ec1abe5cc5fb', 'about-tools-click-up', 'de', 'ClickUp', ''),
  ('e07baf8e-50d4-58de-8607-ec1abe5cc5fb', 'about-tools-click-up', 'nl', 'ClickUp', ''),
  ('e07baf8e-50d4-58de-8607-ec1abe5cc5fb', 'about-tools-click-up', 'es', 'ClickUp', ''),
  ('c771cb62-c90a-5b82-ab30-268705d3d30d', 'about-tools-git-and-git-hub', 'en', 'Git and GitHub', ''),
  ('c771cb62-c90a-5b82-ab30-268705d3d30d', 'about-tools-git-and-git-hub', 'fr', 'Git et GitHub', ''),
  ('c771cb62-c90a-5b82-ab30-268705d3d30d', 'about-tools-git-and-git-hub', 'de', 'Git und GitHub', ''),
  ('c771cb62-c90a-5b82-ab30-268705d3d30d', 'about-tools-git-and-git-hub', 'nl', 'Git en GitHub', ''),
  ('c771cb62-c90a-5b82-ab30-268705d3d30d', 'about-tools-git-and-git-hub', 'es', 'Git y GitHub', ''),
  ('759671c1-df9c-5494-96a1-dba5f0b90eeb', 'about-ai-gemini', 'en', 'Gemini', ''),
  ('759671c1-df9c-5494-96a1-dba5f0b90eeb', 'about-ai-gemini', 'fr', 'Gemini', ''),
  ('759671c1-df9c-5494-96a1-dba5f0b90eeb', 'about-ai-gemini', 'de', 'Gemini', ''),
  ('759671c1-df9c-5494-96a1-dba5f0b90eeb', 'about-ai-gemini', 'nl', 'Gemini', ''),
  ('759671c1-df9c-5494-96a1-dba5f0b90eeb', 'about-ai-gemini', 'es', 'Gemini', ''),
  ('0901bcfd-1c1a-59be-9844-2baa041ef04d', 'about-ai-ollama', 'en', 'Ollama', ''),
  ('0901bcfd-1c1a-59be-9844-2baa041ef04d', 'about-ai-ollama', 'fr', 'Ollama', ''),
  ('0901bcfd-1c1a-59be-9844-2baa041ef04d', 'about-ai-ollama', 'de', 'Ollama', ''),
  ('0901bcfd-1c1a-59be-9844-2baa041ef04d', 'about-ai-ollama', 'nl', 'Ollama', ''),
  ('0901bcfd-1c1a-59be-9844-2baa041ef04d', 'about-ai-ollama', 'es', 'Ollama', ''),
  ('efd89e2f-6ed8-5e01-b149-1794c9a7bb69', 'about-languages-english-proficient', 'en', 'English — proficient', ''),
  ('efd89e2f-6ed8-5e01-b149-1794c9a7bb69', 'about-languages-english-proficient', 'fr', 'Anglais — courant', ''),
  ('efd89e2f-6ed8-5e01-b149-1794c9a7bb69', 'about-languages-english-proficient', 'de', 'Englisch — fließend', ''),
  ('efd89e2f-6ed8-5e01-b149-1794c9a7bb69', 'about-languages-english-proficient', 'nl', 'Engels — vaardig', ''),
  ('efd89e2f-6ed8-5e01-b149-1794c9a7bb69', 'about-languages-english-proficient', 'es', 'Inglés — competente', ''),
  ('7b5bc7cd-b914-5618-9193-434f37caccb1', 'about-languages-french-basic', 'en', 'French — basic', ''),
  ('7b5bc7cd-b914-5618-9193-434f37caccb1', 'about-languages-french-basic', 'fr', 'Français — notions de base', ''),
  ('7b5bc7cd-b914-5618-9193-434f37caccb1', 'about-languages-french-basic', 'de', 'Französisch — Grundkenntnisse', ''),
  ('7b5bc7cd-b914-5618-9193-434f37caccb1', 'about-languages-french-basic', 'nl', 'Frans — basiskennis', ''),
  ('7b5bc7cd-b914-5618-9193-434f37caccb1', 'about-languages-french-basic', 'es', 'Francés — básico', '')
) AS source (parent_id, parent_guard, locale, name, description)
WHERE EXISTS (
  SELECT 1 FROM public.cms_skills parent
  WHERE parent.id = source.parent_id::uuid
    AND parent.slug = source.parent_guard
)
ON CONFLICT DO NOTHING;

INSERT INTO public.cms_journey_entries (id, entry_type, organization, start_date, end_date, external_url, media_asset_id, publication_status, sort_order)
VALUES
  ('a51ea739-aa18-5f7c-98fc-dafa6fef18f1', 'education', NULL, NULL, NULL, NULL, NULL, 'published', 0),
  ('25b18342-1313-59ea-b5c8-b2a7ac9cceb3', 'milestone', 'VISHI Higher Institute', NULL, NULL, NULL, NULL, 'published', 1),
  ('f436155c-ac3b-5943-b515-76f5a29a45e8', 'hackathon', 'CAMIHACK 2026', NULL, NULL, NULL, NULL, 'published', 2),
  ('15269adf-9fbe-563c-b93f-1faf08f7e88b', 'education', 'VISHI Higher Institute', NULL, NULL, NULL, NULL, 'published', 3),
  ('4b9fc706-b83b-5f0c-9c1b-dcf813b5893c', 'experience', 'Looping Binary Company', NULL, NULL, NULL, NULL, 'published', 4),
  ('2b6e4bc5-3320-54be-b0f1-a19ff0e4141a', 'experience', 'TechSquad Cameroon', NULL, NULL, NULL, NULL, 'published', 100),
  ('030e8935-ad34-5a3e-b230-e58aede45b53', 'internship', 'VISHI Holdings', NULL, NULL, NULL, NULL, 'published', 101),
  ('2994e84d-6a7b-59b4-b06c-c76474ae999e', 'internship', 'Pefscom System Group', NULL, NULL, NULL, NULL, 'published', 102)
ON CONFLICT DO NOTHING;

INSERT INTO public.cms_journey_entry_translations (journey_entry_id, locale, title, description, date_label)
SELECT source.parent_id::uuid, source.locale, source.title, source.description, source.date_label
FROM (VALUES
  ('a51ea739-aa18-5f7c-98fc-dafa6fef18f1', 'education', 'en', 'University entry', 'Started university studies in 2023 and began the journey into software engineering and development.', '2023'),
  ('a51ea739-aa18-5f7c-98fc-dafa6fef18f1', 'education', 'fr', 'Entrée à l''université', 'Début des études universitaires en 2023, avec une formation en ingénierie logiciel et développement.', '2023'),
  ('a51ea739-aa18-5f7c-98fc-dafa6fef18f1', 'education', 'de', 'Beginn des Studiums', 'Beginn des Studiums im Jahr 2023 und Einstieg in Software Engineering und Softwareentwicklung.', '2023'),
  ('a51ea739-aa18-5f7c-98fc-dafa6fef18f1', 'education', 'nl', 'Start aan de universiteit', 'In 2023 begonnen met de universitaire studie en de ontwikkeling richting software-engineering en softwareontwikkeling.', '2023'),
  ('a51ea739-aa18-5f7c-98fc-dafa6fef18f1', 'education', 'es', 'Inicio universitario', 'Inicio de los estudios universitarios en 2023 y comienzo del recorrido en ingeniería de software y desarrollo.', '2023'),
  ('25b18342-1313-59ea-b5c8-b2a7ac9cceb3', 'milestone', 'en', 'HND & first examination system', 'Obtained the HND at VISHI Higher Institute in 2025 and developed a basic examination-management system supporting multiple-choice questions (MCQs).', '2025'),
  ('25b18342-1313-59ea-b5c8-b2a7ac9cceb3', 'milestone', 'fr', 'HND et premier système d''examens', 'Obtention du HND à VISHI Higher Institute en 2025 et création d''un système simple de gestion d''examens avec des questions à choix multiples.', '2025'),
  ('25b18342-1313-59ea-b5c8-b2a7ac9cceb3', 'milestone', 'de', 'HND und erstes Prüfungssystem', '2025 den HND am VISHI Higher Institute erworben und ein einfaches Prüfungsverwaltungssystem mit Multiple-Choice-Fragen (MCQs) entwickelt.', '2025'),
  ('25b18342-1313-59ea-b5c8-b2a7ac9cceb3', 'milestone', 'nl', 'HND en eerste examensysteem', 'In 2025 het HND behaald aan VISHI Higher Institute en een eenvoudig examenbeheersysteem ontwikkeld met ondersteuning voor meerkeuzevragen (MCQ''s).', '2025'),
  ('25b18342-1313-59ea-b5c8-b2a7ac9cceb3', 'milestone', 'es', 'HND y primer sistema de exámenes', 'Obtención del HND en VISHI Higher Institute en 2025 y desarrollo de un sistema básico de gestión de exámenes con preguntas de opción múltiple (MCQ).', '2025'),
  ('f436155c-ac3b-5943-b515-76f5a29a45e8', 'hackathon', 'en', 'CAMIHACK 2026 · Buea', 'Participated in CAMIHACK 2026 in Buea in April. Worked with a team to build Enviro Guard, a cholera-prediction platform.', 'April 2026'),
  ('f436155c-ac3b-5943-b515-76f5a29a45e8', 'hackathon', 'fr', 'CAMIHACK 2026 · Buea', 'Participation à CAMIHACK 2026 à Buea en avril. Travail en équipe sur Enviro Guard, une plateforme pour prévoir le choléra.', 'Avril 2026'),
  ('f436155c-ac3b-5943-b515-76f5a29a45e8', 'hackathon', 'de', 'CAMIHACK 2026 · Buea', 'Im April an CAMIHACK 2026 in Buea teilgenommen und gemeinsam mit einem Team Enviro Guard, eine Plattform zur Cholera-Vorhersage, entwickelt.', 'April 2026'),
  ('f436155c-ac3b-5943-b515-76f5a29a45e8', 'hackathon', 'nl', 'CAMIHACK 2026 · Buea', 'In april deelgenomen aan CAMIHACK 2026 in Buea en met een team gewerkt aan Enviro Guard, een platform voor cholerapredictie.', 'April 2026'),
  ('f436155c-ac3b-5943-b515-76f5a29a45e8', 'hackathon', 'es', 'CAMIHACK 2026 · Buea', 'Participación en CAMIHACK 2026 en Buea en abril. Colaboración con un equipo para crear Enviro Guard, una plataforma de predicción del cólera.', 'Abril de 2026'),
  ('15269adf-9fbe-563c-b93f-1faf08f7e88b', 'education', 'en', 'BAC+3 (BTech) in Software Engineering', 'Obtained the BAC+3 (BTech) in Software Engineering at VISHI Higher Institute in 2026. The earlier examination project evolved into KORA, with structured questions, AI-assisted marking, and MediaPipe-based examination proctoring. KORA was defended with an Excellent grade.', '2026'),
  ('15269adf-9fbe-563c-b93f-1faf08f7e88b', 'education', 'fr', 'BAC+3 (BTech) en ingénierie logicielle', 'Obtention de la qualification BAC+3 (BTech) en ingénierie logicielle à VISHI Higher Institute en 2026. L''ancien projet d''examen est devenu KORA, avec des questions structurées, une correction aidée par l''IA et une surveillance avec MediaPipe. KORA a été présenté avec la mention Excellent.', '2026'),
  ('15269adf-9fbe-563c-b93f-1faf08f7e88b', 'education', 'de', 'BAC+3 (BTech) in Software Engineering', '2026 den Abschluss BAC+3 (BTech) in Software Engineering am VISHI Higher Institute erworben. Aus dem früheren Prüfungsprojekt wurde KORA mit strukturierten Fragen, KI-gestützter Bewertung und MediaPipe-basierter Prüfungsaufsicht. KORA wurde mit der Note Excellent verteidigt.', '2026'),
  ('15269adf-9fbe-563c-b93f-1faf08f7e88b', 'education', 'nl', 'BAC+3 (BTech) in Software Engineering', 'In 2026 de kwalificatie BAC+3 (BTech) in Software Engineering behaald aan VISHI Higher Institute. Het eerdere examenproject groeide uit tot KORA, met gestructureerde vragen, AI-ondersteunde beoordeling en proctoring op basis van MediaPipe. KORA werd verdedigd met het predicaat Excellent.', '2026'),
  ('15269adf-9fbe-563c-b93f-1faf08f7e88b', 'education', 'es', 'BAC+3 (BTech) en Ingeniería de Software', 'Obtención de la titulación BAC+3 (BTech) en Ingeniería de Software en VISHI Higher Institute en 2026. El proyecto de exámenes anterior evolucionó a KORA, con preguntas estructuradas, corrección asistida por IA y supervisión de exámenes basada en MediaPipe. KORA obtuvo la calificación Excellent.', '2026'),
  ('4b9fc706-b83b-5f0c-9c1b-dcf813b5893c', 'experience', 'en', 'Looping Binary Company', 'Currently attending junior developer internship/training with Looping Binary Company and working with a team.', 'Current'),
  ('4b9fc706-b83b-5f0c-9c1b-dcf813b5893c', 'experience', 'fr', 'Looping Binary Company', 'Stage et formation de développeuse junior chez Looping Binary Company, avec du travail en équipe.', 'En cours'),
  ('4b9fc706-b83b-5f0c-9c1b-dcf813b5893c', 'experience', 'de', 'Looping Binary Company', 'Aktuelle Teilnahme an einem Junior-Developer-Praktikum bzw. Training bei Looping Binary Company und Mitarbeit in einem Team.', 'Aktuell'),
  ('4b9fc706-b83b-5f0c-9c1b-dcf813b5893c', 'experience', 'nl', 'Looping Binary Company', 'Momenteel een junior developer-stage/training volgen bij Looping Binary Company en samenwerken met een team.', 'Huidig'),
  ('4b9fc706-b83b-5f0c-9c1b-dcf813b5893c', 'experience', 'es', 'Looping Binary Company', 'Actualmente cursa prácticas/formación como desarrolladora junior en Looping Binary Company y trabaja con un equipo.', 'Actualidad'),
  ('2b6e4bc5-3320-54be-b0f1-a19ff0e4141a', 'experience', 'en', 'Technical Division Lead / Co-Founder', 'Lead the coding team and contribute to technical direction.
Built the six-page bilingual company website.
Prepared project-track and SRS work for Pharmacy Management, Real Estate Listing, and Logistics/Delivery progressive web applications.
Contributed strategy work for InternifyCM.', 'Ongoing'),
  ('2b6e4bc5-3320-54be-b0f1-a19ff0e4141a', 'experience', 'fr', 'Responsable technique / Cofondatrice', 'Diriger l''équipe de développement et contribuer à l''orientation technique.
Créer le site bilingue de l''entreprise, avec six pages.
Préparer les étapes de projet et les documents SRS pour des applications de pharmacie, d''annonces immobilières et de livraison.
Contribuer à la stratégie d''InternifyCM.', 'En cours'),
  ('2b6e4bc5-3320-54be-b0f1-a19ff0e4141a', 'experience', 'de', 'Leiterin der technischen Abteilung / Mitgründerin', 'Leitung des Coding-Teams und Mitwirkung an der technischen Ausrichtung.
Entwicklung der sechseitigen zweisprachigen Unternehmenswebsite.
Erstellung von Projektplänen und SRS-Unterlagen für Progressive Web Apps in den Bereichen Apothekenverwaltung, Immobilienangebote und Logistik/Lieferung.
Mitwirkung an der Strategiearbeit für InternifyCM.', 'Laufend'),
  ('2b6e4bc5-3320-54be-b0f1-a19ff0e4141a', 'experience', 'nl', 'Hoofd technische afdeling / Medeoprichter', 'Het codingteam leiden en bijdragen aan de technische koers.
De tweetalige bedrijfswebsite van zes pagina''s gebouwd.
Projectplannen en SRS-documentatie opgesteld voor progressive webapps voor apotheekbeheer, vastgoedaanbod en logistiek/bezorging.
Bijgedragen aan de strategie voor InternifyCM.', 'Lopend'),
  ('2b6e4bc5-3320-54be-b0f1-a19ff0e4141a', 'experience', 'es', 'Responsable de la división técnica / Cofundadora', 'Liderar el equipo de programación y contribuir a la dirección técnica.
Crear el sitio web empresarial bilingüe de seis páginas.
Preparar planes de proyecto y documentos SRS para aplicaciones web progresivas de gestión de farmacias, anuncios inmobiliarios y logística/entrega.
Contribuir a la estrategia de InternifyCM.', 'En curso'),
  ('030e8935-ad34-5a3e-b230-e58aede45b53', 'internship', 'en', 'Intern Associate', 'Supported call-center operations and executive-assistant work.
Led and coordinated four interns.
Managed scheduling and records, using ClickUp for task organization.', '20 January–20 April 2025'),
  ('030e8935-ad34-5a3e-b230-e58aede45b53', 'internship', 'fr', 'Associée stagiaire', 'Soutenir le centre d''appels et les tâches d''assistante de direction.
Encadrer et coordonner quatre stagiaires.
Gérer les emplois du temps et les dossiers avec ClickUp.', '20 janvier–20 avril 2025'),
  ('030e8935-ad34-5a3e-b230-e58aede45b53', 'internship', 'de', 'Praktikumsmitarbeiterin', 'Unterstützung des Callcenters und Aufgaben als Assistentin der Geschäftsleitung.
Leitung und Koordination von vier Praktikantinnen und Praktikanten.
Verwaltung von Terminen und Unterlagen sowie Aufgabenorganisation mit ClickUp.', '20. Januar–20. April 2025'),
  ('030e8935-ad34-5a3e-b230-e58aede45b53', 'internship', 'nl', 'Stagiair-associate', 'Callcenterwerk en ondersteuning van de directie verzorgd.
Vier stagiairs begeleid en gecoördineerd.
Afspraken en dossiers beheerd en ClickUp gebruikt voor taakorganisatie.', '20 januari–20 april 2025'),
  ('030e8935-ad34-5a3e-b230-e58aede45b53', 'internship', 'es', 'Asociada en prácticas', 'Apoyar las operaciones del centro de llamadas y las tareas de asistente ejecutiva.
Liderar y coordinar a cuatro personas en prácticas.
Gestionar horarios y registros, y organizar tareas con ClickUp.', '20 de enero–20 de abril de 2025'),
  ('2994e84d-6a7b-59b4-b06c-c76474ae999e', 'internship', 'en', 'Software Development Intern', 'Contributed to website and mobile application development.
Worked with React and developed desktop software using C#.
Provided basic Windows and computer-network support.', '1 June–30 September 2024'),
  ('2994e84d-6a7b-59b4-b06c-c76474ae999e', 'internship', 'fr', 'Stagiaire en développement logiciel', 'Contribuer au développement de sites web et d''applications mobiles.
Travailler avec React et développer des logiciels de bureau en C#.
Donner une aide de base sur Windows et les réseaux.', '1 juin–30 septembre 2024'),
  ('2994e84d-6a7b-59b4-b06c-c76474ae999e', 'internship', 'de', 'Praktikantin in der Softwareentwicklung', 'Mitarbeit an der Entwicklung von Websites und mobilen Anwendungen.
Arbeit mit React und Entwicklung von Desktopsoftware mit C#.
Grundlegende Unterstützung für Windows und Computernetzwerke.', '1. Juni–30. September 2024'),
  ('2994e84d-6a7b-59b4-b06c-c76474ae999e', 'internship', 'nl', 'Stagiair softwareontwikkeling', 'Bijgedragen aan de ontwikkeling van websites en mobiele applicaties.
Met React gewerkt en desktopsoftware ontwikkeld met C#.
Basisondersteuning geboden voor Windows en computernetwerken.', '1 juni–30 september 2024'),
  ('2994e84d-6a7b-59b4-b06c-c76474ae999e', 'internship', 'es', 'Desarrolladora de software en prácticas', 'Contribuir al desarrollo de sitios web y aplicaciones móviles.
Trabajar con React y desarrollar software de escritorio con C#.
Ofrecer asistencia básica con Windows y redes informáticas.', '1 de junio–30 de septiembre de 2024')
) AS source (parent_id, parent_guard, locale, title, description, date_label)
WHERE EXISTS (
  SELECT 1 FROM public.cms_journey_entries parent
  WHERE parent.id = source.parent_id::uuid
    AND parent.entry_type = source.parent_guard
)
ON CONFLICT DO NOTHING;

INSERT INTO public.cms_page_sections (id, page_key, section_key, publication_status, is_visible, sort_order)
VALUES
  ('4ffeeae0-9b24-543a-a86d-206b34410be6', 'about', 'profile', 'published', TRUE, 0)
ON CONFLICT DO NOTHING;

INSERT INTO public.cms_page_section_translations (page_section_id, locale, content)
SELECT source.parent_id::uuid, source.locale, source.content::jsonb
FROM (VALUES
  ('4ffeeae0-9b24-543a-a86d-206b34410be6', 'about/profile', 'en', '{"introduction":"My Software Engineering background shapes how I approach useful, connected software. I work across frontend and backend development, APIs, web and mobile experiences, and integrated systems.","biography":"Gwanmesia Emma Julienne Bidmia is a Software Engineer with a BAC+3 (BTech) qualification, Full-Stack Developer, Web and Mobile Developer, and Graphic Designer. Her work spans MERN technologies, C#, practical web and mobile development, and AI-powered systems.","career_objectives":""}'),
  ('4ffeeae0-9b24-543a-a86d-206b34410be6', 'about/profile', 'fr', '{"introduction":"Ma formation en ingénierie logiciel guide la création de logiciels utiles. Je travaille sur le frontend, le backend, les API et les expériences web et mobiles.","biography":"Gwanmesia Emma Julienne Bidmia est ingénieure logiciel avec une qualification BAC+3 (BTech), développeuse full-stack, développeuse web et mobile et designer graphique. Elle travaille avec MERN, C#, le développement web et mobile et les systèmes avec IA.","career_objectives":""}'),
  ('4ffeeae0-9b24-543a-a86d-206b34410be6', 'about/profile', 'de', '{"introduction":"Mein Hintergrund im Software Engineering prägt meinen Ansatz für nützliche, vernetzte Software. Ich arbeite an Frontend und Backend, APIs sowie Web- und Mobile-Erlebnissen.","biography":"Gwanmesia Emma Julienne Bidmia ist Software Engineerin mit einem Abschluss BAC+3 (BTech), Full-Stack-Entwicklerin, Web- und Mobile-Entwicklerin sowie Grafikdesignerin. Ihre Erfahrung umfasst MERN-Technologien, C#, praktische Web- und Mobile-Entwicklung und KI-gestützte Systeme.","career_objectives":""}'),
  ('4ffeeae0-9b24-543a-a86d-206b34410be6', 'about/profile', 'nl', '{"introduction":"Mijn achtergrond in Software Engineering vormt mijn aanpak voor nuttige, verbonden software. Ik werk aan frontend en backend, API''s en web- en mobiele ervaringen.","biography":"Gwanmesia Emma Julienne Bidmia is software-engineer met een kwalificatie BAC+3 (BTech), full-stackdeveloper, web- en mobiledeveloper en grafisch ontwerper. Haar ervaring omvat MERN-technologieën, C#, praktische web- en mobiele ontwikkeling en AI-systemen.","career_objectives":""}'),
  ('4ffeeae0-9b24-543a-a86d-206b34410be6', 'about/profile', 'es', '{"introduction":"Mi formación en Ingeniería de Software orienta mi manera de crear software útil y conectado. Trabajo en frontend, backend, API y experiencias web y móviles.","biography":"Gwanmesia Emma Julienne Bidmia es ingeniera de software con una titulación BAC+3 (BTech), desarrolladora full-stack, desarrolladora web y móvil, y diseñadora gráfica. Su experiencia abarca tecnologías MERN, C#, desarrollo web y móvil práctico y sistemas basados en IA.","career_objectives":""}')
) AS source (parent_id, parent_guard, locale, content)
WHERE EXISTS (
  SELECT 1 FROM public.cms_page_sections parent
  WHERE parent.id = source.parent_id::uuid
    AND parent.page_key || '/' || parent.section_key = source.parent_guard
)
ON CONFLICT DO NOTHING;

COMMIT;
