import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { NgIf, NgFor } from '@angular/common';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { ApiService, errorMessage } from '../../../core/api.service';
import { AuthService } from '../../../core/auth.service';

@Component({
  selector: 'app-cuentas-registradas',
  standalone: true,
  imports: [NgIf, NgFor],
  templateUrl: './cuentas-registradas.html',
  styleUrl: './cuentas-registradas.scss',
})
export class CuentasRegistradas implements OnInit {
  accounts: any[] = [];
  msg = '';
  isError = false;
  loading = false;

  constructor(
    private api: ApiService,
    private auth: AuthService,
    private router: Router,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit() { this.load(); }

  async load() {
    this.loading = true;
    try {
      const data = await firstValueFrom(this.api.bankAccounts(this.auth.user()?.gym_id || ''));
      this.accounts = data.bank_accounts || [];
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

  edit(a: any) {
    this.router.navigate(['/pagos/cuentas'], { state: { editAccount: a } });
  }

  async remove(a: any) {
    const ok = confirm(`Eliminar la cuenta ${a.bank_name} (${a.account_number})?`);
    if (!ok) return;
    try {
      await firstValueFrom(this.api.deleteBankAccount(a.id));
      this.msg = 'Cuenta eliminada.';
      this.isError = false;
      await this.load();
    } catch (e: any) {
      this.msg = errorMessage(e);
      this.isError = true;
    } finally {
      this.cdr.detectChanges();
    }
  }

  typeLabel(t: string): string {
    return t === 'CHECKING' ? 'Corriente' : 'Ahorros';
  }
}
