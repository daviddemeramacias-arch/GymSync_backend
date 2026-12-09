import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgIf, NgFor } from '@angular/common';
import { firstValueFrom } from 'rxjs';
import { ApiService, errorMessage } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';

@Component({
  selector: 'app-socios',
  standalone: true,
  imports: [FormsModule, NgIf, NgFor],
  templateUrl: './socios.html',
  styleUrl: './socios.scss',
})
export class Socios implements OnInit {
  msg = '';
  isError = false;
  gyms: any[] = [];
  nextGymId = '';

  user: any = { first_name: '', last_name: '', phone: '', email: '', gym_id: '' };

  constructor(private api: ApiService, private auth: AuthService, private cdr: ChangeDetectorRef) {
    this.user.gym_id = this.auth.user()?.gym_id || '';
  }

  async ngOnInit() {
    await this.loadGymSequence();
  }

  private setMsg(msg: string, isError = false) {
    this.msg = msg;
    this.isError = isError;
  }

  async loadGymSequence() {
    try {
      const data = await firstValueFrom(this.api.gyms());
      this.gyms = data.gyms || [];
      this.nextGymId = data.next_id || '001';
      // El socio pertenece al gimnasio del dueño; el "siguiente ID" solo se usa
      // si se pulsa "Usar siguiente" (para dar de alta un gimnasio nuevo).
      if (!this.user.gym_id) this.user.gym_id = this.auth.user()?.gym_id || '001';
    } catch (e: any) {
      this.setMsg(errorMessage(e), true);
    } finally {
      this.cdr.detectChanges();
    }
  }

  useNextGymId() {
    this.user.gym_id = this.nextGymId;
  }

  /** Acepta cualquier ID escrito a mano (1, 01, 002...) y lo deja en 3 dígitos. */
  normalizeGym() {
    const digits = String(this.user.gym_id || '').replace(/\D/g, '').slice(0, 3);
    this.user.gym_id = digits ? digits.padStart(3, '0') : '';
  }

  async createUser() {
    try {
      this.normalizeGym();
      const data = await firstValueFrom(this.api.createUser(this.user));
      this.setMsg(`Socio creado: ${data.user?.id || ''} - PIN inicial: ${data.pin || ''}`);
      // Mantiene el último Gym ID usado para registrar varios socios seguidos.
      const gym = this.user.gym_id;
      this.user = { first_name: '', last_name: '', phone: '', email: '', gym_id: gym || this.auth.user()?.gym_id || '' };
      await this.loadGymSequence();
    } catch (e: any) {
      this.setMsg(errorMessage(e), true);
    } finally {
      this.cdr.detectChanges();
    }
  }
}
