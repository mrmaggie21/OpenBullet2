import { Component, HostListener, OnInit } from '@angular/core';
import { faWrench } from '@fortawesome/free-solid-svg-icons';
import { ConfirmationService, MessageService } from 'primeng/api';
import { Observable } from 'rxjs';
import { DeactivatableComponent } from 'src/app/shared/guards/can-deactivate-form.guard';
import { FieldValidity } from 'src/app/shared/utils/forms';
import { BrowserType, CaptchaServiceType, ParallelizerType, RLSettingsDto } from '../../dtos/settings/rl-settings.dto';
import { SettingsService } from '../../services/settings.service';

@Component({
  selector: 'app-rl-settings',
  templateUrl: './rl-settings.component.html',
  styleUrls: ['./rl-settings.component.scss'],
})
export class RlSettingsComponent implements OnInit, DeactivatableComponent {
  @HostListener('window:beforeunload') confirmLeavingWithoutSaving(): boolean {
    return !this.touched;
  }

  // Listen for CTRL+S on the page
  @HostListener('document:keydown.control.s', ['$event'])
  onKeydownHandler(event: KeyboardEvent) {
    event.preventDefault();

    if (!this.touched) {
      return;
    }

    if (this.canSave()) {
      this.saveSettings();
    } else {
      this.messageService.add({
        severity: 'error',
        summary: 'Erro',
        detail: 'Alguns campos são inválidos, por favor corrija-os antes de salvar',
      });
    }
  }

  fieldsValidity: { [key: string]: boolean } = {};
  settings: RLSettingsDto | null = null;
  touched = false;
  faWrench = faWrench;
  parallelizerTypes: ParallelizerType[] = [
    ParallelizerType.TaskBased,
    ParallelizerType.ThreadBased,
    ParallelizerType.ParallelBased,
  ];
  browserTypes: BrowserType[] = [BrowserType.Chrome, BrowserType.Firefox];
  captchaServiceTypes: CaptchaServiceType[] = [
    CaptchaServiceType.TwoCaptcha,
    CaptchaServiceType.AntiCaptcha,
    CaptchaServiceType.CustomTwoCaptcha,
    CaptchaServiceType.DeathByCaptcha,
    CaptchaServiceType.CaptchaCoder,
    CaptchaServiceType.ImageTyperz,
    CaptchaServiceType.CapMonster,
    CaptchaServiceType.AzCaptcha,
    CaptchaServiceType.CaptchasIo,
    CaptchaServiceType.RuCaptcha,
    CaptchaServiceType.SolveCaptcha,
    CaptchaServiceType.TrueCaptcha,
    CaptchaServiceType.NineKw,
    CaptchaServiceType.CustomAntiCaptcha,
    CaptchaServiceType.CapSolver,
    CaptchaServiceType.CapMonsterCloud,
    CaptchaServiceType.HumanCoder,
    CaptchaServiceType.Nopecha,
    CaptchaServiceType.NoCaptchaAi,
    CaptchaServiceType.MetaBypassTech,
    CaptchaServiceType.CaptchaAi,
    CaptchaServiceType.NextCaptcha,
    CaptchaServiceType.EzCaptcha,
    CaptchaServiceType.EndCaptcha,
    CaptchaServiceType.BestCaptchaSolver,
    CaptchaServiceType.CapGuru,
    CaptchaServiceType.Aycd,
  ];
  CaptchaServiceType = CaptchaServiceType;

  constructor(
    private settingsService: SettingsService,
    private confirmationService: ConfirmationService,
    private messageService: MessageService,
  ) { }

  canDeactivate() {
    if (!this.touched) {
      return true;
    }

    // Ask for confirmation and return the observable
    return new Observable<boolean>((observer) => {
      this.confirmationService.confirm({
        message: 'Você tem alterações não salvas. Tem certeza de que deseja sair?',
        header: 'Confirmação',
        icon: 'pi pi-exclamation-triangle',
        accept: () => {
          observer.next(true);
          observer.complete();
        },
        reject: () => {
          observer.next(false);
          observer.complete();
        },
      });
    });
  }

  ngOnInit(): void {
    this.getSettings();
  }

  getSettings() {
    this.settingsService.getRuriLibSettings().subscribe((settings) => {
      this.settings = settings;
    });
  }

  saveSettings() {
    if (this.settings === null) return;
    this.settingsService.updateRuriLibSettings(this.settings).subscribe((settings) => {
      this.messageService.add({
        severity: 'success',
        summary: 'Salvo',
        detail: 'As configurações foram salvas com sucesso',
      });
      this.touched = false;
      this.settings = settings;
    });
  }

  confirmRestoreDefaults() {
    this.confirmationService.confirm({
      message: `Você está prestes a restaurar as configurações padrão. 
      Tem certeza de que deseja continuar?`,
      header: 'Confirmação',
      icon: 'pi pi-exclamation-triangle',
      accept: () => this.restoreDefaults(),
    });
  }

  restoreDefaults() {
    this.settings = null;
    this.settingsService.getDefaultRuriLibSettings().subscribe((defaultSettings) => {
      this.settingsService.updateRuriLibSettings(defaultSettings).subscribe((settings) => {
        this.messageService.add({
          severity: 'success',
          summary: 'Restaurado',
          detail: 'Configurações restauradas para os valores padrão',
        });
        this.settings = settings;
      });
    });
  }

  onValidityChange(validity: FieldValidity) {
    this.fieldsValidity = {
      ...this.fieldsValidity,
      [validity.key]: validity.valid,
    };
  }

  // Can save if touched and every field is valid
  canSave() {
    return this.touched && Object.values(this.fieldsValidity).every((v) => v);
  }

  onCaptchaServiceChange(newValue: CaptchaServiceType) {
    this.settings!.captchaSettings.currentService = newValue;
  }

  checkCaptchaBalance() {
    this.settingsService.checkCaptchaBalance(this.settings!.captchaSettings).subscribe((resp) => {
      this.messageService.add({
        severity: 'info',
        summary: 'Saldo',
        detail: `O saldo para ${this.settings!.captchaSettings.currentService} é ${resp.balance}`,
      });
    });
  }
}
