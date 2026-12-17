import { Component, inject, OnInit } from '@angular/core';
import { BoutonThemeComponent } from '../theme/bouton-theme.component';
import { CarnetService } from '../core/carnet.service';
import { FormsModule } from '@angular/forms';
import { CarteComponent } from '../carte/carte.component';
import { ActionsGroupeComponent } from '../groupes/actions-groupe.component';
import { DialoguesComponent } from '../dialogues/dialogues.component';

@Component({
  selector: 'app-accueil',
  imports: [FormsModule, CarteComponent, ActionsGroupeComponent, BoutonThemeComponent, DialoguesComponent],
  templateUrl: './accueil.component.html',
  styleUrl: './accueil.component.css',
})
export class AccueilComponent implements OnInit {
  readonly vm = inject(CarnetService);
  ngOnInit() {
    if (this.vm.session()) void this.vm.afficherMesGroupes();
  }
}
