**1. Funcionalitats essencials definides a la PAC 2**
- Autenticació, redirecció per rol, tancament de sessió i guards de rutes - tots els rols
- Gestió d'alumnat (alta, edició, desactivació, cerca i filtre) - Admin
- Classes i matèries amb assignació de professorat  - Admin
- Assistència: passar llista amb quatre estats (P/A/L/J) - Admin
- Assistència: estat d'avui, setmana i historial amb filtre - Parent
- Qualificacions: registre per avaluació i trimestre - Teacher
- Qualificacions: consulta per matèria, trimestre i mitjana general - Parent
- Anuncis: publicar, fixar i esborrar (Admin, Teacher)
- Anuncis: llegir i confirmar assistència (RSVP) - Parent
- Recompte de respostes RSVP - Admin
- Dashboard del professorat (classes del dia i alertes) - Teacher
- Dashboard de la família (assistència d'avui) - Parent
- Dashboard de l'administració (resum estadístic) - Admin (parcial)
  
**2. Tecnologies i justificació**
- Frontend -> Angualr amb NgModules -> 17.3
- Components UI -> Angular Material -> 17
- Estils -> SCSS
- Backend -> Supabase (PostgreSQL, Auth, RLS) -> supabase-js v2
- Desplegament -> Netlify
- Control de versions -> Git i GitHub

Com expliquem a la memòria, escollim Angular 17 amb NgModule ja que cada rol té el seu mòdul (`AdminModule`, `TeacherModule`, `ParentModule`) que es descarrega només quan l'usuari hi entra (lazy loading). Ho practicàrem a la PAC 5 sobre rendiment a la matèria Angular Avançant. Després de fer recerca, ens adonem que NgModules encaixa de manera directa amb aquesta separació, i és l'arquitectura documentada a la memòria. 

Pel que fa Supabase, el TFM s'orienta al frontend. Supabase dona en un sol servei una base de dades PostgreSQL, autenticació amb tokens JWT i seguretat per fila (RLS) dins la mateixa base de dades. Això permet aplicar el control d'accés on realment importa, i no només al codi Angular.

**3. Execució del projecte**

- Com instal·lem/executem?

```typescript
git clone https\://github.com/VicenteDomingo/SumeliaEdu.git

cd SumeliaEdu

npm install

npm start ->  servidor de desenvolupament a http://localhost:4200
```

- Compilació i comprovació

```typescript
npm run build                      ->     compilació de producció (mateixa que fa Netlify)

npx serve -s dist/sumeliaedu/browser  -> prova de la versió de producció en local

git grep "console.log" src             -> comprovació: no ha de retornar res

git grep -i "service_role"             -> comprovació: no ha de retornar res
```

- Connexió amb Supabase
  
`src/environments/environment.development.ts`   → ng serve

`src/environments/environment.ts`               → ng build (producció)

- Quins són els usuaris de prova?
  
Administració -> `admin@westwood.ac.bw`

Professorat -> `teacher@westwood.ac.bw`

Família 1 -> `parent@westwood.ac.bw`

Família 2 -> `parent2@westwood.ac.bw`

**4. Arquitectura**
- Mòduls i rutes. Un mòdul per rol, amb lazy loading i guards a nivell de ruta
  
```typescript
{
  path: 'admin',
  canActivate: [authGuard, roleGuard('admin')],
  loadChildren: () => import('./admin/admin.module').then(m => m.AdminModule)
}
```

- `AuthModule` -> `/auth/login`
- `AdminModule` -> `/admin/dashboard`, `/admin/students`, `/admin/students/new`, `/admin/students/:id/edit`, `/admin/classes`, `/admin/announcements`
- `TeacherModule` -> `/teacher/dashboard`, `/teacher/attendance`, `/teacher/attendance/:subjectId`, `/teacher/grades`, `/teacher/announcements`
- `ParentModule` -> `/parent/dashboard`, `/parent/attendance`, `/parent/attendance/:childId`, `/parent/grades`, `/parent/announcements`
- `SharedModule` -> Components, guards, serveis, models i utilitats comuns
  
  
- Directori de Carpetes

  <img src="./src/assets/directori_beta.png" alt="directori de carpetes de SumeliaEdu_Beta" width="200">


- **Serveis**. 
  
Val a dir que cada servei concentra les consultes d’una àrea. Cap component crea la seua pròpia connexió.

 **Servei -> Taules -> Mètodes**

- `SupabaseService` -> `profiles` i Auth -> `signIn`, `signOut`, `getSession`, `getProfile`, `getCurrentProfile`, `client`

- `NotificationService` -> `showSuccess`, `showError`

- `StudentService` -> `students`, `classes`, `profiles` -> `getStudents`, `getStudent`, `getClasses`, `getParents`, `createStudent`, `updateStudent`, `setActive`

- `ClassService` -> `classes`, `subjects`, `profiles` -> `getClasses`, `getTeachers`, `getSubjects`, `createClass`, `createSubject`

- `AttendanceService` -> `subjects`, `students`, `attendance` -> `getToday`, `getTeacherSubjects`, `getStudentsOfClass`, `getAttendance`, `getAttendanceOfSubjects`, `saveAttendance`

- `ChildAttendanceService` -> `attendance` -> `getAttendance`

- `GradeService` -> `grades` -> `getGrades`, `saveGrades`, `getChildGrades`

- `AnnouncementService` -> `announcements`, `rsvp_responses` -> `getAnnouncements`, `createAnnouncement`, `deleteAnnouncement`, `getRsvps`, `saveRsvp`

**5. Fases que hem seguit per desenvolupar el projecte**

Hem intentat seguir el mateix cicle: dades de prova servei, components, ruta, proves manuals i el commit que pertocava

- **Fase 0: dades de prova**. Fa referència a classes, matèries i alumnes emulat l’escola de Botswana on vaig treballar  (database/05_seed_data.sql).

- **Fase 1: gestió d’alumnat (Admin)**. Cobreix un llistat amb cercador i xips per classe; alta i edició amb el mateix formulari (la ruta decideix: amb :id edita, sense :id crea). Desactivar un alumne no l'esborra: students no té política DELETE. L'school_id el llegeix l'aplicació del perfil de l'administrador, no l'escriu l'usuari.

```typescript
ng generate service shared/services/student

ng generate component admin/students/student-list

ng generate component admin/students/student-form
````

- **Fase 2: classes i matèries (Admin)**. La pantalla pare carrega les dades i els dos fills guarden. Quan un fill guarda, emet created i el pare torna a carregar les llistes.

```typescript
ng generate service shared/services/class

ng generate component admin/classes/classes-page

ng generate component admin/classes/class-form

ng generate component admin/classes/subject-form
```

- **Fase 3: passar llista (Teacher)**. Trobem quatre estats per alumne (P, A, L, J), barra de progrés, nota opcional per als no presents i el botó "Mark all as present", que redueix el temps per llista;

```typescript
ng generate service shared/services/attendance

ng generate component shared/nav-shell

ng generate component teacher/attendance/take-attendance
````

- **Fase 4: assistència de la família (Parent)**. L’assistència és força important a l’escoles target. El dashboard amb l'estat d'avui i la setmana. Si un dia té diverses matèries, mana l'estat més greu: absent, tard, justificat, present.

```typescript
ng generate service shared/services/child-attendance

ng generate component shared/status-badge --change-detection OnPush

ng generate component parent/attendance/attendance-history
````

- **Fase 5: qualificacions**. En aquests funcionalitat, les columnes no són fixes: surten dels noms d'avaluació guardats, i el professor en pot crear de noves amb nom i màxim. A més, les mitjanes es calculen en percentatge, perquè un 18 sobre 20 i un 78 sobre 100 es puguin comparar.

```typescript
ng generate service shared/services/grade

ng generate component teacher/grades/enter-grades

ng generate component parent/grades/grades-view
```

- **Fase 6: anuncis i menú de l’administració**. L’administrador/a publica per a tots i totes, famílies, professorat o una classe; pot fixar l'anunci i demanar confirmació, i en veu el recompte. D’altra banda, el professorat només publica anuncis de les seves classes, sense fixar i sense RSVP. Finalment, la família veu els anuncis que li corresponen i respon sí o no. Si canvia de resposta, s'actualitza.
ng generate service shared/services/announcement

```typescript
ng generate component shared/announcement-card --change-detection OnPush

ng generate component admin/announcements/announcements-admin

ng generate component teacher/announcements/announcements-teacher

ng generate component parent/announcements/announcements-parent
````

**6. Seguretat: autenticació i permisos**

- **Les quatre capes**

```typescript
  - Capa 1. Guards d’Angular. Hi ha sessió i el rol coincideix amb la ruta? 

  - Capa 2. Rol de base de dades anon sense accés; authenticated amb mínim de privilegi (GRANT)

  - Capa 3. RLS (polítiques). Quines files pot veure o escriure cada usuari? 

  - Capa 4. Restriccions. CHECK, UNIQUE i claus forànies validen cada dada.
```  

- **Com ens autentiquem?**
 
  1. L’usuari escriu correu i contrasenya
  2. Angular crida supabase.auth.signInWithPassword()
  3. Supabase Auth valida les credencials contra auth.users i retorna un token JWT.
  4. supabase-js el desa a Local Storage (clau sb-<projecte>-auth-token), l’envia en cada petició i el renova abans que aquest caduque ( 1 hora per defecte).
  5. Angular llegeix profiles per saber el rol.
  6. Redirecciona bé a /admin/dashboard, /teacher/dashboard o /parent/dashboard.
   
- Com decideixen les RLS. Una vegada s’ha activat en una taula, no podem accedir a res fins que hi ha polítiques que obrin accés (denegació per defecte). Quan una taula té diverses polítiques per a la mateixa operació, es combinen amb OR: una fila és visible si qualsevol política la permet.

```typescript
CREATE POLICY "nom"

ON taula FOR operació

USING (condició)        -- quines files EXISTENTS puc veure o tocar

WITH CHECK (condició);    -- quines files NOVES o modificades puc escriure
```

**Permisos aplicats per taula**
- `schools`. Admin llegeix i modifica la seua. Teacher i Parent llegeixen la seua
- `profiles`. Admin llegeix els de la seua escola. També teacher i Parent
- `classes`. Admin gestió completa. Teacher i Parent sols consulta
- `students`. Admin CRUD. Teacher llegeix i Parent sols els fills
- `subjects`. Admin gestió completa. Teacher i Parent consulta
- `attendance`. Admin llegeix. Teacher gestió completa. Parent sols consulta fills
- `grades`. Admin no hi ha política. Teacher gestio completa. Parent consulta fills
- `announcements`. Admin gestió completa. Teacher llegeix. Crea els de la seua classe. Esborra els seus. Parent llegeix tots, famíles i clase dels fills.
- `rsvp_responses`. Admin llegeix les de la seua escola. Teacher cap i Parents llegeix, crea i modifica sols les seues, i sols d’anuncis amb RSVP.
  
- Què fan els Guards?
  
  - `authGuard` -> Comprovem que hi ha sessió activa. Si no, redirigim al login.
  - `roleGuard(‘admin’)` -> Comprovem la sessió, llegeix el perfil i compara el rol amb el de la ruta.

`roleGuard` és una funció que retorna un guard, i per això es reutilitza per als tres rols. S'executen en ordre i el primer que retorna false atura la navegació. Un guard canActivate s'avalua després que el router hagi carregat el mòdul del lazy loading, de manera que el seu codi es pot descarregar encara que no s'activi. No és un risc per a les dades, que estan protegides per RLS. Evitar la descàrrega requeriria canMatch.

**7. Integritat de les dades**

En aquest aspecte, la validació és doble: d’una banda, Angular dona missatges clars a l’usuari. D’altra banda, la base de dades garanteix la regla encara que el frontend ens done error o algun intente manipular la petició. 

- **Restricció de la base de dades**

  - `attendance`: UNIQUE (student_id, subject_id, date) -> Un alumne no té dos registres d'una matèria el mateix dia.
  - `attendance`: CHECK status IN (...) -> Una nota per alumne, matèria, trimestre i avaluació.
  - `grades`: grades_unique_assessment -> Una nota per alumne, matèria, trimestre i avaluació.
  - `grades`: grades_score_range -> score entre 0 i max_score, o NULL
  - `grades`: grades_max_positive -> max_score > 0, evitem dividir per zero.
  - `grades`: CHECK term IN (1, 2, 3) -> El term és vàlid?
  - `announcements`: announcements_class_target -> Establim que un anunci de classe necessita classe, i els altres no en poden tenir.
  - `announcements`: CHECK target IN (...) -> Es destinatari vàlid
  - rsvp_responses: UNIQUE (announcements_id, user_id) -> Una resposta per persona i anunci.
  - `profiles`: CHECK role IN (...) -> Solament admin, teacher, parent.
  - `students`: CHECK gender IN (...) -> Solament male, female, other
  
- **On validem cada capa?**
  
  - Nota entre 0 i el màxim. Angular -> mètode `getScoreError()` abans d’enviar, amb el nom de l’alumne. BBDD -> `grades_score_range`.
  - Avaluació repetida. Angular -> mètode `getAssessmentError()`. BBDD -> `grades_unique_assessment`.
  - Llista d’assistència completa. Angular -> mètode `getSaveError()`.
  - Duplicat d’assistència. Angular -> `upsert`. BBDD -> `UNIQUE (student_id, subject_id, date)`.
  - Anunci de classe sense classe. Angular -> El formulari exigeix classe. BBDD -> `announcements_class_target`.
  - Camps obligatoris i longituds. Angular -> `Validators.required`, `minLength`. BBDD ->` NOT NULL`
  - Valors permesos (rol, estat, gènere). Angular -> Tipus d'unió de TypeScript. BBDD -> `CHECK`.
  
 
**8. Integració entre rols**
   
Com hem comentat al darrer correu que enviàrem al tutor, el que escriu un rol ho llegeix un alter mitjançant una mateixa taula. Cap pantalla es comunica directament amb una altra: la integració la fa la base de dades.

**9. Desplegament**

Publiquem la versió beta a Netlify amb desplegament continu: cada git push a main executa npm run build i publica dist/sumeliaedu/browser.

El següent tutorial ens serveix com a inspiració : https://www.youtube.com/watch?v=GxzdrUQCAD0 

netlify. toml: 

```typescript
[build]

  command = "npm run build"

  publish = "dist/sumeliaedu/browser"

[build.environment]

  NODE_VERSION = "20"

[[redirects]]

  from = "/*"

  to = "/index.html"

  status = 200
````

- La regla de redirecció és necessària perquè Angular resol les rutes al navegador. Sense ella, recarregar a /admin/students donaria un 404.
- Netlify només serveix fitxers estàtics. Tota la lògica de seguretat continua a Supabase.
- A Supabase, Authentication → URL Configuration conté la URL de Netlify i localhost.
La anon key està pensada per ser pública i va dins del JavaScript que descarrega el navegador. Les dades les protegeixen RLS i les restriccions. La clau service_role, que se saltaria totes les polítiques, no s'utilitza mai al frontend ni consta al repositori.

**10. Treball pendent**

1. Dashboard de l'administració: quatre targetes de resum i, en escriptori, botó "Add Student" a dalt a la dreta.
2. Comprovació d'accessibilitat amb Lighthouse i proves amb lectors de pantalla.
3. Proves d'usabilitat amb usuaris reals, segons la metodologia definida a la memòria.