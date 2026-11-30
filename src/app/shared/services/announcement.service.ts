// Una vegada definies des interfícies específiques, és a dir, l'estructura de dades, passem al Servei. El servei que ara presentem ens permetrà comunicar-se amb la taula announcements i la taula rsvp_responses de la BBDD Supabse

import { Injectable } from '@angular/core';
import { SupabaseService } from './supabase.service';
import { // tipus de l'arxiu database.models.ts
  AnnouncementData, // dades que enviem en publicar un anunci 
  AnnouncementWithDetails, // dades dels anuncis que recuperem
  RsvpData, // dades que enviem en guardar una resposta
  RsvpResponse // estructura d'una resposta RSVP recuperada
} from '../models/database.models';

@Injectable({ 
  providedIn: 'root' 
})
export class AnnouncementService {

  constructor(private supabase: SupabaseService) {} // this.supabse.client (consultar, inserter, modificar i eliminar dades)

  // Mètode per recuperar els anuncis que l'usuari actual té permís per consultar/veure. Cada rol decideix els seus. Aquesta política l'hem. definit als RLS. Primers els fixats, i dintre de cada grup, els més recents.
  async getAnnouncements() { // async -> sol·licitem informació a Supabase
    const { data, error } = await this.supabase.client
      .from('announcements') // volem consultar els registres de la taula announcements
      .select('*, profiles(full_name), classes(name)') // volem totes les columnes -> (*), el nom complet del perfil que publica l'anunci -> profiles(full_name), i el nom de la classe associada a l'anunci -> classes(name)
      .order('pinned', { ascending: false }) // 1r -> ordenem els anuncis segons el camp 'pinned' (anuncis fixes apareixen primer) i ordre descendent
      .order('created_at', { ascending: false }); // 2n -> ordenem, dins de cada grup els anuncis més recents

      // Els filtres s'han creat a les RLS. I aquesta funció serveix per als 3 rols: admin, teacher, parent. Així, evitem repetir filtres a Angular i permet que la BBDD siga la responsable de controlar els permisos

    return { 
      data: data as AnnouncementWithDetails[] | null, // un array d'objectes AnnouncementWithDetails o null, si no hi ha dades
      error 
    };

    // Un resum del mètode getAnnouncements()
    // 1. Angular sol·licita els anuncis
    // 2. Supabase consulta annuncements, profiles i classes
    // 3. RLS determina quins anuncis pot veure l'usuari
    // 4. El resultat: anuncis ordenats i si hi ha possible error
  }

  // Mètode per publicar un nou anunci
  async createAnnouncement(announcement: AnnouncementData) { // passem per paràmetre un objecte de tipus AnnouncementData, amb les seues propietats
    return await this.supabase.client
    .from('announcements') // seleccionem la taula announcements de Supabse
    .insert(announcement); // introduïm el nou anunci. Objecte amb les propietats requerides
  }

  // Mètode per eliminar un anunci. Va a dir que, les respostes RSVP es borren sols, en aplicar el ON DELETE CASCADE
  async deleteAnnouncement(id: string) { // passem per paràmetre l'id de l'anunci que volem borrar
    return await this.supabase.client
    .from('announcements')
    .delete()
    .eq('id', id); // Elimina l'anunci l'id del qual siga igua a l'id rebut per la funció
  }

  // Mètode que emmagatzema les respostes RSVP de les famílies als anuncis que sol·liciten confirmació. Una família sols reb les seues. L'ADMIN rep totes les de la seua escola
  async getRsvps() { // no hi ha paràmetres. Sol·licitem les respostes RSVP i deixem que les polítiques definides RLS determinen quines pot rebre l'usuari connectat -> CREATE POLICY "rsvp_own_select" 
            // ON rsvp_responses FOR SELECT 
            // USING (user_id = auth.uid());
    const { data, error } = await this.supabase.client
      .from('rsvp_responses')
      .select('*');

    return { 
      data: data as RsvpResponse[] | null, 
      error 
    };
  }

  // Mètode permet que una família responga a un anunci que sol·licita confirmació (RSVP). Allò interessant és que, si la família canvia d'opinió, podem actualitzar (upsert) la seua resposta sense crear una fila duplicada a la BBDD
  async saveRsvp(rsvp: RsvpData) { // paràmetre amb les dades que volem desar -> objecte tipus RsvpData (estructura)
    return await this.supabase.client
      .from('rsvp_responses')
      .upsert(rsvp, { onConflict: 'announcement_id,user_id' }); // combinem dues operacions: 1. Si encara no existeix una resposta per a eixa combinació d'anunci i família -> inserta una fila nova; 2. Si ja existeix una resposta per a eixa combinació, actualiza
  }
}
