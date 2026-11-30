// La targeta compartida. Els 3 rols mostren un anunci amb el mateix aspecte/estructura. Ho fem sols una vegada. Tot i que cada rol té permisos i accions diferents, hi ha elements visuals comuns: títol, contingut, autor, data, destinatari i, si correspon, RSVP. En lloc de repetir el codi 3 vegades, creem un component compartit. 

import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { AnnouncementWithDetails } from '../models/database.models'; // importem el model/estructura d'anunci creat.  Representa l'estructura d'un anunci. A més de les seues dades, inclou el om de l'autor (profiles.full_name) i el nom de la classe (classes.name). La nostra targeta rebrà un anunci amb tota la informació preparada

@Component({
  selector: 'app-announcement-card',
  templateUrl: './announcement-card.component.html',
  styleUrl: './announcement-card.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush // Activem l'estratègia OnPush. Amb aquesta opció de rendiment, li diem a Angular que no necessita comprovar contínuament si ha canviat quelcom dins del component. El seu contingut depen de les dades que reb mitjançant @Input
})
export class AnnouncementCardComponent {

  @Input() announcement: AnnouncementWithDetails | null = null; // propietat que pot rebre informació des del component pare AnnouncementAdminComponent. També pot ser null ja que inicialment el component pot existir abans de que el pare haja rebut els anuncis de Supabse

  // A qui va dirigit. Amb aquest getter podem accedir a un resultat com si fos una propietat
  get audience(): string {
    const item = this.announcement; // this ja que announcement és una propietat de classe. Accedim a ella amb this.announcement

    if (!item) { // Si no hi ha anunci ...
      return ''; // ...retorna string buit
    }

    if (item.target === 'class') { // Comprovem si el destinatari de l'anunci és una classe concreta
      return item.classes ? item.classes.name : 'One class';
    }

    if (item.target === 'parents') { // Comprovem si va dirigit a les famílies
      return 'Parents';
    }

    if (item.target === 'teachers') { // Comprovem si va dirigit als professors
      return 'Teachers';
    }

    return 'Everyone'; // en cas que cap de les anteriors condicions es complisca, retoran 'Everyone' -> 'all'
  }
}
