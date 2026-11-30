INSERT INTO announcements ( -- Anem a instertar registres nous a la taula announcements
  school_id, 
  author_id, 
  title, 
  body, 
  target, 
  class_id, 
  pinned, 
  rsvp
) VALUES

-- 1. Anunci per a les famílies, fixat i amb RSVP
(
  'a0000000-0000-0000-0000-000000000001', 
  '3a480045-4949-436c-9514-62995ab7f6d0',
  'Parent meeting this Friday',
  'Dear parents, we invite you to our Term 2 parent meeting on Friday at 3:00pm in the Main Hall.',
  'parents',
  NULL, 
  true, 
  true),

-- 2. Anunci general per a tota l'escola
(
  'a0000000-0000-0000-0000-000000000001', '3a480045-4949-436c-9514-62995ab7f6d0',
  'Exam schedule Term 2',
  'The Term 2 exams run from 10 to 14 November. Please check the timetable with your child.',
  'all', 
  NULL, 
  false, 
  false
),

-- 3. Anunci del professor per a la classe 6A
(
  'a0000000-0000-0000-0000-000000000001', 'e45aeac9-b673-4136-955a-b6315d6cfee3',
  'Sports kit reminder',
  'Please bring the sports kit on Wednesday.',
  'class', 'c0000000-0000-0000-0000-000000000001', false, false
),

-- 4. Anunci del professor per a la classe 7B
(
  'a0000000-0000-0000-0000-000000000001', 'e45aeac9-b673-4136-955a-b6315d6cfee3',
  'Homework reminder',
  'Homework is due on Thursday.',
  'class', 
  'c0000000-0000-0000-0000-000000000002', 
  false, 
  false
),

-- 5. Anunci per als professors
(
  'a0000000-0000-0000-0000-000000000001', '3a480045-4949-436c-9514-62995ab7f6d0',
  'Staff meeting on Monday',
  'Staff meeting at 8:00am in the staff room.',
  'teachers', 
  NULL, 
  false, 
  false
);