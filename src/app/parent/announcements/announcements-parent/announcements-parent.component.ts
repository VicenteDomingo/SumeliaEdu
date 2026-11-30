import { Component, OnInit } from '@angular/core';
import { AnnouncementService } from '../../../shared/services/announcement.service';
import { SupabaseService } from '../../../shared/services/supabase.service';
import { NotificationService } from '../../../shared/services/notification.service';
import { AnnouncementWithDetails, RsvpAnswer } from '../../../shared/models/database.models';
import { PARENT_NAV } from '../../parent-nav';

@Component({
  selector: 'app-announcements-parent',
  templateUrl: './announcements-parent.component.html',
  styleUrl: './announcements-parent.component.scss'
})
export class AnnouncementsParentComponent implements OnInit {

  navItems = PARENT_NAV;
  announcements: AnnouncementWithDetails[] = []; // desem els anuncis que recuperem de Supabase. Tipat a AnnouncementWithDetails[]. Cada element de l'array serà un anunci amb: informació bàsica de l'anunci, nom de l'autor, nom de la classe

  // La respuesta de esta familia a cada anuncio: { idDelAnuncio: 'yes' | 'no' }
  answers: Record<string, RsvpAnswer> = {}; // propietat que ens permetrà desar les respostes RSVP que han donat les famílies als diferents anuncis. Fem us d'una estructura que ja hem utilizat anteriorment Record<key, value> -> "Record<K, V>: TypeScript utility for object literals where keys are strings or a union of string literals. Clean and lightweight." https://dev.to/safal_bhandari/typescript-choosing-between-record-and-map-for-key-value-data-514a

  // Així, answers actua com un diccionari on key -> id de l'anunci i value -> la resposta. Aleshores sabem quin botó cal pintar com escollit sense necessitat d'una variable per anunci. 

  userId = '';
  loading = true;

  constructor(
    private announcementService: AnnouncementService,
    private supabase: SupabaseService,
    private notification: NotificationService
  ) {}

  async ngOnInit() {
    await this.loadProfile();
    await this.loadAnnouncements();
    await this.loadAnswers();
    this.loading = false;
  }

  private async loadProfile() {
    const profile = await this.supabase.getCurrentProfile();

    if (profile) {
      this.userId = profile.id;
    }
  }

  // Mètode per recuperar els anuncis que pot consultar/veure la família (definits segons les RLS) i emmagatzemar-los a la propietat announcements
  private async loadAnnouncements() {
    const result = await this.announcementService.getAnnouncements();

    if (result.error) {
      this.notification.showError('Could not load the announcements.');
    }

    this.announcements = result.data ?? [];
  }

  // Mètode per recuperar les respostes RSVP que la família ja ha enviat i desar-les a la propietat answers
  private async loadAnswers() {
    const result = await this.announcementService.getRsvps();

    if (result.error) {
      this.notification.showError('Could not load your answers.');
    }

    for (const rsvp of result.data ?? []) {
      if (rsvp.response !== null) {
        this.answers[rsvp.announcement_id] = rsvp.response;
      }
    }
  }

  // Mètode on es permet que una família responga a un anunci que sol·licita confirmació d'assistència (Rendez-Vous S'il Vous Plaît)
  async answer(announcementId: string, response: RsvpAnswer) {
    const { error } = await this.announcementService.saveRsvp({
      announcement_id: announcementId,
      user_id: this.userId,
      response: response
    });

    if (error) {
      this.notification.showError('Could not save your answer. Try again.');
      return;
    }

    this.answers[announcementId] = response;
    this.notification.showSuccess('Answer saved.');
  }
}
