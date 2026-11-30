// Classe per controlar la pantalla d'administració d'anuncis de la nostra App SumeliaEdu

// L'adminstrador podrà
// 1. Consultar anuncis publicats
// 2. Consultar les respostes RSVP de les famílies
// 3. Consultar les classes de l'escola
// 4. Crear i publicar anuncis
// 5. Decidir a qui va dirigit cada anunci
// 6. Fixar anuncis importants (pinned)
// 7. Sol·licitar respostes RSVP
// 8. Eliminar anuncis

import { Component, OnInit } from '@angular/core';
import { 
  FormBuilder, // creació de formularis
  FormControl, // cada camp individual del formulari
  FormGroup,   // agrupa diversos camps en el formulari
  FormGroupDirective, // accedim a la directiva del formulari HTML
  Validators // regles de validació dels camps
} from '@angular/forms'; // Per als formularis reactius
import { AnnouncementService } from '../../../shared/services/announcement.service'; // per a la taula announcements i les respostes rsvp_responses
import { ClassService } from '../../../shared/services/class.service'; // informació sobre les classes -> admin publica anunci cal saber la classe al desplegable
import { SupabaseService } from '../../../shared/services/supabase.service'; // saber el perfil d'usuari connectat. A més -> school_id
import { NotificationService } from '../../../shared/services/notification.service'; // 
import {
  AnnouncementData,
  AnnouncementTarget,
  AnnouncementWithDetails,
  RsvpAnswer,
  RsvpResponse,
  SchoolClass
} from '../../../shared/models/database.models'; // interfícies i tipus
import { ADMIN_NAV } from '../../admin-nav'; // menú de navegació

// Tipus TypeScript per a definir l'estructura del formulari de l'anunci. Camps del formulari i tipus de dades de cadascun
type AnnouncementFormControls = {
  title: FormControl<string>;
  body: FormControl<string>;
  target: FormControl<AnnouncementTarget>;
  class_id: FormControl<string>;
  pinned: FormControl<boolean>;
  rsvp: FormControl<boolean>;
};

@Component({
  selector: 'app-announcements-admin',
  templateUrl: './announcements-admin.component.html',
  styleUrl: './announcements-admin.component.scss'
})
export class AnnouncementsAdminComponent implements OnInit {

  navItems = ADMIN_NAV;
  announcementForm: FormGroup<AnnouncementFormControls>; // propietat que emmagatzema els controls definits a AnnouncementFormControls

  announcements: AnnouncementWithDetails[] = []; // emmagatzema a un array buit els anuncis que recuperem de Supabase. Inicialment buit ja que, Angular, en crear el component, encara no hem acabat de consultar Supabase
  rsvps: RsvpResponse[] = []; // emmagatzemem les respostes enviades per les famílies als anuncis que sol·liciten RSVP
  classes: SchoolClass[] = []; // emmagatzema les classes de l'escola -> admin pot publicar un anunci dirigit a una classe específica

  schoolId = ''; // emmagatzema l'id de l'escola a la que pertany l'Admin
  userId = ''; // emmagatzema l'id de l'usuari que inicia sessió. En aquest cas, l'id de l'Admin (author_id)

  // Las opciones del desplegable "Send to"
  audiences: { value: AnnouncementTarget; label: string }[] = [ // emmagatzema els diferents destinataris dels anuncis. Cada element de l'array és un objecte amb dues propietats: value -> tipat a AnnouncementTarget, i label -> tipat com a string. Amb [] -> diem que és un array d'objectes
    { value: 'all', label: 'Everyone' },
    { value: 'parents', label: 'Parents' },
    { value: 'teachers', label: 'Teachers' },
    { value: 'class', label: 'One class' }
  ];

  loading = true; // indiquem que el component s'està carregant (boolean)
  saving = false; // indiquem el procés de publicació d'un anunci (boolean)

  constructor(
    private fb: FormBuilder,
    private announcementService: AnnouncementService,
    private classService: ClassService,
    private supabase: SupabaseService,
    private notification: NotificationService
  ) {
    this.announcementForm = this.fb.nonNullable.group({ // Formulari Reactiu. Preparem i controlem els camps amb FormBuilder Amb nonNullable no s'adment null com a valor. "NonNullableFormBuilder is similar to FormBuilder, but automatically constructed FormControl elements have {nonNullable: true} and are non-nullable." https://angular.dev/api/forms/NonNullableFormBuilder
      title: ['', 
        [
          Validators.required, 
          Validators.minLength(3)
        ]
      ],
      body: ['', 
        [
          Validators.required, 
          Validators.minLength(3)
        ]
      ],
      target: ['all' as AnnouncementTarget], // valor inicial amb el seu tipo, d'igual forma que gender al formulari d'alumnat
      class_id: [''], // control per a l'id de la classe seleccionada
      pinned: [false], // Ja que ordenàvem en 1r lloc els anuncis pinned -> .order('pinned', { ascending: false })
      rsvp: [false]
    });
  }

  async ngOnInit() {
    await this.loadProfile(); // obtenim el pefil de l'usuari connectat (schoolId i userId) -> qui usa l'apliació i a quina escola va?. Necessari per publicar anuncis
    await this.loadData(); // anuncis (pantalla), respostes (famílies han contestat) i classes (destinatari)
    this.loading = false;
  }

  // Getter que ens permetrà saber si cal mostrar el desplegable de clase
  get showClassSelect(): boolean {
    return this.announcementForm.controls.target.value === 'class'; // accedim al formulari -> controls -> target (destinatari) -> value (qui és?) -> 'class'
  }


  private async loadProfile() { // Mètode que ens diu: qui és l'admin i escola?
    const profile = await this.supabase.getCurrentProfile();

    if (profile) {
      this.schoolId = profile.school_id; // escola de l'anunci
      this.userId = profile.id; // autor de l'anunci
    }
  }

  // Mètode per preparar les dades que necessita la vista de l'ADMIN. Recuperem de Supabase: els anuncis publicats, les respostes RSVP de les famílies i les classes de l'escola
  private async loadData() {
    const announcementsResult = await this.announcementService.getAnnouncements(); // emmagatzema els anuncis publicats a partir del Servei AnnouncementService (.from('announcements').select('*, profiles(full_name), classes(name)')) -> anuncis, autor i classe
    const rsvpResult = await this.announcementService.getRsvps(); // Fem ús del mateix servei. Ara cridem al mètode getRsvps() -> taula rsvp_responses
    const classesResult = await this.classService.getClasses(); // cerquem al servei ClassService per desar les classes -> classes disponibles quan l'admin vulga publicar un anunci dirigit a una classe concreta

    if (announcementsResult.error || rsvpResult.error || classesResult.error) { // comprovem si falla alguna de les 3 consultes
      this.notification.showError('Could not load the announcements.');
    }

    this.announcements = announcementsResult.data ?? []; // desem els anuncis
    this.rsvps = rsvpResult.data ?? []; // desem les respostes 
    this.classes = classesResult.data ?? []; // desem les classes
  }

  // Mètode que ens permet comptar quantes famíles han respost 'yes' o 'no' a un anunci concret
  countAnswers(announcementId: string, answer: RsvpAnswer): number { // passem 2 paràmetres: 1 -> Id de l'anunci que volem consultar, per conèixer el num. de respostes; 2. El tipus de resposta: type RsvpAnswer = 'yes' | 'no';
    return this.rsvps.filter(rsvp => // this.rsvps -> respostes RSVP que hem recuperat de Supabase. 
      rsvp.announcement_id === announcementId && rsvp.response === answer
    ).length; // amb filter, volem filtrar els elements de l'array. En aquest cas, volem conservar les respostes que corresponguen a l'anunci i al tipus de resposta que estem cercant
  }

  async onSubmit(formDirective: FormGroupDirective) { // Mètode per publicar un anunci des del formulari. Passem per paràmetre un objecte de tipus FormGroupDirective -> controla el formulari des de l'HTML
    if (this.announcementForm.invalid) { // mostrem els missatges de validacions
      this.announcementForm.markAllAsTouched();
      return; // parem l'execució del mètode
    }

    const value = this.announcementForm.getRawValue(); // variable on desem els valors del formulari

    if (value.target === 'class' && value.class_id === '') { // volem evitar ací que l'ADMIN publique un anunci dirigit a una classe, sense haber seleccionat cap classe
      this.notification.showError('Select a class.');
      return;
    }

    this.saving = true; // activem l'estat de desar

    const announcement: AnnouncementData = { // constant de tipus AnnouncementData. Després de validar el formulari i recuperat els valors, preparem l'objecte amb l'estructura exacta que espera el nostre servei per publicar un anunci a Supabase. 
      school_id: this.schoolId, 
      author_id: this.userId,
      title: value.title,
      body: value.body,
      target: value.target,
      class_id: value.target === 'class' ? value.class_id : null, // Operador ternari. Si el destinatari seleccionat es una classe, desem el seu id. En cas contrari, desem null. No deixem un string buit (''), ja que volem mantenir la coherència entre Angular i Supabase (CHECK ((target = 'class' AND class_id IS NOT NULL) OR (target <> 'class' AND class_id IS NULL)))
      pinned: value.pinned,
      rsvp: value.rsvp
    };

    const { error } = await this.announcementService.createAnnouncement(announcement); // Enviem l'anunci a Supabase -> AnnouncementService té els mètodes per comunicar-se amb la taula announcements de Supabse. Cridem a createAnnounement() on: accedim al client Supabse, seleccionem la taula announcements, executem .insert(announcement) -> insterta l'objecte preparat
    this.saving = false; // desactivem l'estat de guardat

    if (error) { // Cal comprovar si ha ocorregut un error
      this.notification.showError('Could not publish the announcement. Try again.');
      return;
    }

    this.notification.showSuccess('Announcement published.');
    formDirective.resetForm( // amb resetForm(), resetegem el formulari a l'estat inicial
      { 
        title: '', 
        body: '', 
        target: 'all', // predeterminat
        class_id: '', 
        pinned: false, 
        rsvp: false 
      }
    );
    await this.loadData(); // actualitzem les dades
  }

  async deleteAnnouncement(item: AnnouncementWithDetails) { // Mètode per eliminar un anunci. Passem com a paràmetre un objecte item de tipus AnnouncementWithDetails (amb author i class)
    const confirmed = confirm('Delete "' + item.title + '" ?'); // constant on demanem la confirmació abans d'eliminar l'anunci (finestra emergent)

    if (!confirmed) { // Si l'Admin no ha confirmat l'eliminació...
      return; // no es borra
    }

    const { error } = await this.announcementService.deleteAnnouncement(item.id);

    if (error) {
      this.notification.showError('Could not delete the announcement.');
      return;
    }

    this.announcements = this.announcements.filter(announcement => announcement.id !== item.id);
    this.notification.showSuccess('Announcement deleted.');
  }
}
