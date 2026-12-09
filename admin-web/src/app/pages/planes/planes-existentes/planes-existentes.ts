import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgFor, NgIf } from '@angular/common';
import { firstValueFrom } from 'rxjs';
import { ApiService, errorMessage } from '../../../core/api.service';

@Component({
  selector: 'app-planes-existentes',
  standalone: true,
  imports: [FormsModule, NgFor, NgIf],
  templateUrl: './planes-existentes.html',
  styleUrl: './planes-existentes.scss',
})
export class PlanesExistentes implements OnInit {
  plans: any[] = [];
  msg = '';
  isError = false;
  loading = false;
  saving = false;
  editing: any = null;

  constructor(private api: ApiService, private cdr: ChangeDetectorRef) {}

  ngOnInit() { this.loadPlans(); }

  async loadPlans() {
    this.loading = true;
    try {
      const data = await firstValueFrom(this.api.plans());
      this.plans = data.plans || [];
      this.msg = '';
      this.isError = false;
    } catch (e: any) {
      this.msg = errorMessage(e);
      this.isError = true;
    } finally {
      this.loading = false;
      this.cdr.detectChanges();
    }
  }

  openEdit(p: any) {
    this.editing = {
      id: p.id,
      name: p.name || '',
      description: p.description || '',
      price: p.price ?? 0,
      duration_days: p.duration_days ?? 30,
      gym_id: p.gym_id || '',
      is_daily: !!p.is_daily,
      is_active: p.is_active !== false,
    };
    this.msg = ''; this.isError = false;
    this.cdr.detectChanges();
  }

  closeEdit() { this.editing = null; this.cdr.detectChanges(); }

  async saveEdit() {
    if (!this.editing) return;
    this.saving = true;
    try {
      const { id, ...body } = this.editing;
      await firstValueFrom(this.api.updatePlan(id, body));
      this.msg = 'Plan actualizado.'; this.isError = false;
      this.closeEdit();
      await this.loadPlans();
    } catch (e: any) {
      this.msg = errorMessage(e); this.isError = true;
    } finally {
      this.saving = false; this.cdr.detectChanges();
    }
  }

  async remove(p: any) {
    const ok = confirm(`Eliminar el plan "${p.name}"?`);
    if (!ok) return;
    try {
      await firstValueFrom(this.api.deletePlan(p.id));
      this.msg = 'Plan eliminado.'; this.isError = false;
      await this.loadPlans();
    } catch (e: any) {
      this.msg = errorMessage(e); this.isError = true;
    } finally {
      this.cdr.detectChanges();
    }
  }
}
