-- 1. Toca, en primer lloc, eliminar les polítiques antigues de la taula announcements, per així poder adaptar-les als tres rols: admin, teacher, parent
DROP POLICY IF EXISTS "announcements_all_admin" ON announcements; -- "remove a row-level security policy from a table" -> https://www.postgresql.org/docs/current/sql-droppolicy.html. "The IF EXISTS decision structure will execute a block of SQL code only if an inner query returns one or more rows" -> https://simplesqltutorials.com/sql-if-exists/
DROP POLICY IF EXISTS "announcements_all_teacher" ON announcements;
DROP POLICY IF EXISTS "announcements_select_parent" ON announcements;

-- 2. Política de l'ADMIN -> gestiona tots els anuncis de la seua escola
CREATE POLICY "announcements_admin_all" -- "define a new row-level security policy for a table" -> https://www.postgresql.org/docs/current/sql-createpolicy.html
ON announcements FOR ALL
USING (school_id = get_my_school_id() AND get_my_role() = 'admin') -- 2 condicions: anunci pertenesca a la mateixa escola que l'usuari que inicia sessió; l'usuari siga l'administrador
WITH CHECK (school_id = get_my_school_id() AND get_my_role() = 'admin');

-- 3. Política del TEACHER -> consultar/llegir els anuncis dirigits a l'escola, als mestres, els que ell ha publicat
CREATE POLICY "announcements_teacher_select"
ON announcements FOR SELECT
USING (
  school_id = get_my_school_id()
  AND get_my_role() = 'teacher'
  AND (target IN ('all', 'teachers') OR author_id = auth.uid())
);

-- 4. Política del TEACHER -> permet publicar anuncis per a les seues classes 
CREATE POLICY "announcements_teacher_insert"
ON announcements FOR INSERT -- permet introduïr registres nous
WITH CHECK ( -- comprovem les dades de l'anunci compleixen les següents condicions
  school_id = get_my_school_id()
  AND get_my_role() = 'teacher'
  AND author_id = auth.uid() -- qui escriu ha de ser el teacher qui inicia sessió
  AND target = 'class' -- sols publica anuncis dirigits a una classe
  AND pinned = false -- 
  AND rsvp = false
  AND class_id IN ( -- afegim una subconsulta: comprovem les classes que ensenya. comprovem que class_id de l'anunci que estem intentant publicar es troba entre els ids que retorna la subconsulta
    SELECT class_id 
    FROM subjects -- preguntem a la taula subjects
    WHERE teacher_id = auth.uid()
  )
);

-- 5. Política del TEACHER -> li permet borrar els seus propis anuncis
CREATE POLICY "announcements_teacher_delete"
ON announcements FOR DELETE
USING (
  get_my_role() = 'teacher' -- l'usuari ha de ser teacher
  AND author_id = auth.uid() -- l'autor de l'anuncia = id del professor que inicia sessió
);

-- 6. Política de PARENTS -> consultem anuncis dirigits a tota l'escola, a les famílies i la classe dels fills
CREATE POLICY "announcements_parent_select"
ON announcements FOR SELECT
USING (
  school_id = get_my_school_id()
  AND get_my_role() = 'parent'
  AND (
    target IN ('all', 'parents')
    OR (target = 'class'
        AND class_id IN (
          SELECT class_id -- La classe de l'anunci és la d'algun dels fills. Seguim el mateix patró que la subconsulta
          FROM students 
          WHERE parent_id = auth.uid())
        )
  )
);

DROP POLICY IF EXISTS "rsvp_own" ON rsvp_responses; -- Eliminem la política si existeix. La substituïm per les següents tres més específiques

-- Parents consulten les seues pròpies respostes
CREATE POLICY "rsvp_own_select"
ON rsvp_responses FOR SELECT
USING (user_id = auth.uid());

-- Les famílies poden insertar les seues respostes. La apliquem quan algú intenta insertar una nova fila en rsvp_responses
CREATE POLICY "rsvp_own_insert"
ON rsvp_responses FOR INSERT
WITH CHECK (
  user_id = auth.uid()
  AND get_my_role() = 'parent'
  AND announcement_id IN (
    SELECT id 
    FROM announcements 
    WHERE rsvp = true
  )
);

-- Modifiquem una resposta RSVP. Per exemple, si una família, després de respondre "Yes" a una reunió, vulguera cambiar a "No"
CREATE POLICY "rsvp_own_update"
ON rsvp_responses FOR UPDATE
USING (user_id = auth.uid())
WITH CHECK (
  user_id = auth.uid()
  AND announcement_id IN ( -- l'anunci al que correspon la resposta ha de seguir tenint activada la opció RSVP i ser visible per a l'usuari mitjançant RLS
    SELECT id 
    FROM announcements 
    WHERE rsvp = true
  )
);

-- Integritat -> fins ara hem creat polítiques que ens diuen qui pot llegir, publicar, modificar o borrar anuncis. Ara: afegim una regla que garanteix que les dades desades a la taula anuncis siguen coherents
ALTER TABLE announcements -- modifiquem l'estructura de la taula announcements
  ADD CONSTRAINT announcements_class_target -- afeguim restricció
  CHECK ( -- comprova la següent condició -> si l'anunci es per a una classe, necesstem identificar-la. Si no és per a una clase, el camp class_id ha d'estar buit
    (target = 'class' AND class_id IS NOT NULL)
    OR (target <> 'class' AND class_id IS NULL)
  );