import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgIf, NgFor, NgClass } from '@angular/common';
import { firstValueFrom } from 'rxjs';
import { ApiService, errorMessage } from '../../../core/api.service';

@Component({
  selector: 'app-compras',
  standalone: true,
  imports: [FormsModule, NgIf, NgFor, NgClass],
  templateUrl: './compras.html',
  styleUrl: './compras.scss',
})
export class Compras implements OnInit {
  orders: any[] = [];
  loadingOrders = false;
  msg = '';
  isError = false;

  constructor(private api: ApiService, private cdr: ChangeDetectorRef) {}

  ngOnInit() {
    this.loadOrders();
  }

  private setMsg(msg: string, isError = false) {
    this.msg = msg;
    this.isError = isError;
  }

  async loadOrders() {
    this.loadingOrders = true;
    try {
      const data = await firstValueFrom(this.api.orders());
      this.orders = data.orders || [];
    } catch (e: any) {
      this.setMsg(errorMessage(e), true);
    } finally {
      this.loadingOrders = false;
      this.cdr.detectChanges();
    }
  }

  async setOrderStatus(o: any, status: string) {
    try {
      await firstValueFrom(this.api.updateOrderStatus(o.id, status));
      this.setMsg(status === 'DELIVERED' ? 'Pedido marcado como entregado' : 'Pedido cancelado');
      await this.loadOrders();
    } catch (e: any) {
      this.setMsg(errorMessage(e), true);
    } finally {
      this.cdr.detectChanges();
    }
  }

  money(value: any): string {
    return Number(value || 0).toLocaleString('es-EC', { style: 'currency', currency: 'USD' });
  }

  formatDate(value: any): string {
    if (!value) return '-';
    const d = new Date(value);
    return isNaN(d.getTime()) ? String(value) : d.toLocaleString('es-EC', {
      day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
    });
  }

  orderStatusClass(status: string): string {
    return status === 'DELIVERED' ? 'ok' : status === 'CANCELLED' ? 'bad' : 'warn';
  }

  orderStatusLabel(status: string): string {
    const map: Record<string, string> = {
      PENDING: 'Pendiente', DELIVERED: 'Entregado', CANCELLED: 'Cancelado',
    };
    return map[status] || status;
  }
}
