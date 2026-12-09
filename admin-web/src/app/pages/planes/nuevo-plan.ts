import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgIf, NgFor } from '@angular/common';
import { firstValueFrom } from 'rxjs';
import { ApiService, errorMessage } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';

@Component({
  selector: 'app-nuevo-plan',
  standalone: true,
  imports: [FormsModule, NgIf, NgFor],
  templateUrl: './nuevo-plan.html',
  styleUrl: './nuevo-plan.scss',
})
export class NuevoPlan implements OnInit {
  msg = '';
  isError = false;
  gyms: any[] = [];
  nextGymId = '';

  plan: any = { name: '', description: '', price: 0, duration_days: 30, gym_id: '' };

  constructor(private api: ApiService, private auth: AuthService, private cdr: ChangeDetectorRef) {
    const gymId = this.auth.user()?.gym_id || '';
    this.plan.gym_id = gymId;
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
      this.nextGymId = data.nextGymId || data.next_id || '001';
      if (!this.plan.gym_id) {
        this.plan.gym_id = this.nextGymId;
      }
      this.syncGym(this.plan.gym_id);
    } catch (e: any) {
      this.nextGymId = this.nextGymId || '001';
      if (!this.plan.gym_id) this.plan.gym_id = this.nextGymId;
      this.setMsg(errorMessage(e), true);
    } finally {
      this.cdr.detectChanges();
    }
  }

  syncGym(gymId: string) {
    const clean = String(gymId || '').replace(/\D/g, '').slice(0, 3);
    this.plan.gym_id = clean;
  }

  useNextGymId() {
    this.syncGym(this.nextGymId);
  }

  async createPlan() {
    try {
      const data = await firstValueFrom(this.api.createPlan(this.plan));
      this.setMsg('Plan creado: ' + (data.plan?.name || data.plan?.id || ''));
      this.plan = { ...this.plan, name: '', description: '', price: 0, duration_days: 30 };
    } catch (e: any) {
      this.setMsg(errorMessage(e), true);
    } finally {
      this.cdr.detectChanges();
    }
  }
}
