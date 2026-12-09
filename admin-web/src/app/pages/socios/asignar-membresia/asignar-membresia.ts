import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgFor, NgIf } from '@angular/common';
import { firstValueFrom } from 'rxjs';
import { ApiService, errorMessage } from '../../../core/api.service';
import { AuthService } from '../../../core/auth.service';

@Component({
  selector: 'app-asignar-membresia',
  standalone: true,
  imports: [FormsModule, NgFor, NgIf],
  templateUrl: './asignar-membresia.html',
  styleUrl: './asignar-membresia.scss',
})
export class AsignarMembresia implements OnInit {
  msg = '';
  isError = false;
  gyms: any[] = [];
  plans: any[] = [];
  socios: any[] = [];
  planType: 'MEMBERSHIP' | 'DAILY' = 'MEMBERSHIP';
  mem: any = { user_id: '', plan_id: '', gym_id: '' };

  constructor(private api: ApiService, private auth: AuthService, private cdr: ChangeDetectorRef) {
    this.mem.gym_id = this.auth.user()?.gym_id || '';
  }

  async ngOnInit() {
    await this.loadGyms();
    await this.loadPlans();
    await this.loadSocios();
  }

  get filteredPlans() {
    return this.plans.filter((p) => this.planType === 'DAILY' ? !!p.is_daily : !p.is_daily);
  }

  get isDailyType() {
    return this.planType === 'DAILY';
  }

  async loadGyms() {
    try {
      const data = await firstValueFrom(this.api.gyms());
      this.gyms = data.gyms || [];
      if (!this.mem.gym_id && this.gyms.length) this.mem.gym_id = this.gyms[0].id;
    } catch {
      this.gyms = [];
    } finally {
      this.cdr.detectChanges();
    }
  }

  async loadPlans() {
    const gymId = (this.mem.gym_id || '').trim();
    try {
      let plans: any[] = [];
      if (gymId) {
        const data = await firstValueFrom(this.api.plans(gymId));
        plans = data.plans || [];
      }
      // Si el Gym ID todavía no tiene planes propios, se muestra el catálogo
      // general para poder asignar la membresía igual.
      if (!plans.length) {
        const all = await firstValueFrom(this.api.plans());
        plans = all.plans || [];
      }
      this.plans = plans;
      this.syncPlanSelection();
    } catch {
      this.plans = [];
    } finally {
      this.cdr.detectChanges();
    }
  }

  async loadSocios() {
    try {
      const gymId = this.mem.gym_id || this.auth.user()?.gym_id || '';
      const data = await firstValueFrom(this.api.socios(gymId));
      this.socios = data.socios || [];
      // Si el socio seleccionado no pertenece al gym actual, limpiar
      if (this.mem.user_id && !this.socios.some((s: any) => s.id === this.mem.user_id)) {
        this.mem.user_id = '';
      }
    } catch {
      this.socios = [];
    } finally {
      this.cdr.detectChanges();
    }
  }

  private gymTimer?: ReturnType<typeof setTimeout>;

  /** El Gym ID se escribe a mano: solo dígitos, hasta 3, rellenado a 3 (2 → 002). */
  onGymIdInput(value: string) {
    const digits = String(value || '').replace(/\D/g, '').slice(0, 3);
    this.mem.gym_id = digits;
    clearTimeout(this.gymTimer);
    // Al completar 3 dígitos se buscan los socios de ese Gym ID sin esperar a salir del campo.
    if (digits.length === 3) {
      this.gymTimer = setTimeout(() => this.onGymChange(), 350);
    }
  }

  async onGymChange() {
    const digits = String(this.mem.gym_id || '').replace(/\D/g, '').slice(0, 3);
    this.mem.gym_id = digits ? digits.padStart(3, '0') : '';
    this.mem.user_id = '';
    await Promise.all([this.loadSocios(), this.loadPlans()]);
  }

  onPlanTypeChange() {
    this.mem.plan_id = '';
    this.syncPlanSelection();
  }

  private syncPlanSelection() {
    const list = this.filteredPlans;
    if (this.isDailyType) {
      // Para Diario: seleccionar automáticamente el plan diario (si existe) y dejar el campo desactivado.
      this.mem.plan_id = list.length ? list[0].id : '';
      return;
    }
    // Membresía: mantener selección manual; limpiar si ya no pertenece al filtro.
    if (this.mem.plan_id && !list.some((p: any) => p.id === this.mem.plan_id)) {
      this.mem.plan_id = '';
    }
  }

  planLabel(p: any) {
    const type = p.is_daily ? 'Diario' : 'Membresía';
    return `${p.name} - $${p.price} (${type})`;
  }

  async assign() {
    if (!/^\d{3}$/.test(this.mem.gym_id || '')) { this.msg = 'Escribe un Gym ID de 3 dígitos (001, 002…).'; this.isError = true; this.cdr.detectChanges(); return; }
    if (!this.mem.user_id) { this.msg = 'Selecciona un socio.'; this.isError = true; this.cdr.detectChanges(); return; }

    try {
      // Para Diario: si no hay plan diario, crear uno automático para el gym.
      if (this.isDailyType && !this.mem.plan_id) {
        const existing = this.plans.find((p: any) => !!p.is_daily && (!p.gym_id || p.gym_id === this.mem.gym_id));
        if (existing) {
          this.mem.plan_id = existing.id;
        } else {
          const created: any = await firstValueFrom(this.api.createPlan({
            gym_id: this.mem.gym_id,
            name: 'Pase Diario',
            description: 'Acceso diario',
            duration_days: 1,
            price: 0,
            is_daily: true,
            is_active: true,
          }));
          const plan = created?.plan || created;
          if (plan?.id) {
            this.plans = [plan, ...this.plans];
            this.mem.plan_id = plan.id;
          }
        }
      }

      if (!this.mem.plan_id) { this.msg = 'Selecciona un plan.'; this.isError = true; this.cdr.detectChanges(); return; }

      const data = await firstValueFrom(this.api.assignMembership(this.mem));
      this.msg = 'Membresía asignada: ' + (data.membership?.id || 'correctamente');
      this.isError = false;
      if (!this.isDailyType) this.mem.plan_id = '';
      this.syncPlanSelection();
    } catch (e: any) {
      this.msg = errorMessage(e);
      this.isError = true;
    } finally {
      this.cdr.detectChanges();
    }
  }
}
