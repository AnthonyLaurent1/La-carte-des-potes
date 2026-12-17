import { Component, inject, OnInit } from '@angular/core';
import { CarnetService } from '../core/carnet.service';
import { FormsModule } from '@angular/forms';
import { CarteComponent } from '../carte/carte.component';
import { ActionsGroupeComponent } from '../groupes/actions-groupe.component';

@Component({
  selector: 'app-accueil',
  imports: [FormsModule, CarteComponent, ActionsGroupeComponent],
  templateUrl: './accueil.component.html',
  styleUrl: './accueil.component.css',
})
export class AccueilComponent implements OnInit {
  readonly vm = inject(CarnetService);
  ngOnInit() {
    if (this.vm.session()) void this.vm.afficherMesGroupes();
  }
}
