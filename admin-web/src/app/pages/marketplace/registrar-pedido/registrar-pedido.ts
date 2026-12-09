import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgIf, NgFor } from '@angular/common';
import { firstValueFrom } from 'rxjs';
import { ApiService, errorMessage } from '../../../core/api.service';
import { AuthService } from '../../../core/auth.service';

@Component({
  selector: 'app-registrar-pedido',
  standalone: true,
  imports: [FormsModule, NgIf, NgFor],
  templateUrl: './registrar-pedido.html',
  styleUrl: './registrar-pedido.scss',
})
export class RegistrarPedido implements OnInit {
  products: any[] = [];
  socios: any[] = [];
  msg = '';
  isError = false;
  order: any = { product_id: '', user_id: '', gym_id: '', quantity: 1 };

  constructor(private api: ApiService, private auth: AuthService, private cdr: ChangeDetectorRef) {
    this.order.gym_id = this.auth.user()?.gym_id || '';
  }

  ngOnInit() {
    this.loadProducts();
    this.loadSocios();
  }

  private setMsg(msg: string, isError = false) {
    this.msg = msg;
    this.isError = isError;
  }

  async loadProducts() {
    try {
      const data = await firstValueFrom(this.api.products(this.order.gym_id));
      this.products = data.products || [];
    } catch {
      this.products = [];
    } finally {
      this.cdr.detectChanges();
    }
  }

  async loadSocios() {
    try {
      const data = await firstValueFrom(this.api.socios());
      this.socios = data.socios || [];
    } catch {
      this.socios = [];
    } finally {
      this.cdr.detectChanges();
    }
  }

  async orderProduct() {
    try {
      const data = await firstValueFrom(this.api.createOrder(this.order));
      this.setMsg('Pedido creado. Token pickup: ' + (data.order?.token || ''));
      this.order = { ...this.order, product_id: '', user_id: '', quantity: 1 };
    } catch (e: any) {
      this.setMsg(errorMessage(e), true);
    } finally {
      this.cdr.detectChanges();
    }
  }

  money(value: any): string {
    return Number(value || 0).toLocaleString('es-EC', { style: 'currency', currency: 'USD' });
  }

}
