import { Component, OnInit, ViewChild } from '@angular/core';
import { faFileLines, faFilterCircleXmark, faPen, faX } from '@fortawesome/free-solid-svg-icons';
import { ConfirmationService, MenuItem, MessageService } from 'primeng/api';
import { EnvironmentSettingsDto } from '../../dtos/settings/environment-settings.dto';
import { CreateWordlistDto } from '../../dtos/wordlist/create-wordlist.dto';
import { UpdateWordlistInfoDto } from '../../dtos/wordlist/update-wordlist-info.dto';
import { WordlistDto } from '../../dtos/wordlist/wordlist.dto';
import { SettingsService } from '../../services/settings.service';
import { WordlistService } from '../../services/wordlist.service';
import { AddWordlistComponent } from './add-wordlist/add-wordlist.component';
import { UploadWordlistComponent } from './upload-wordlist/upload-wordlist.component';

@Component({
  selector: 'app-wordlists',
  templateUrl: './wordlists.component.html',
  styleUrls: ['./wordlists.component.scss'],
})
export class WordlistsComponent implements OnInit {
  envSettings: EnvironmentSettingsDto | null = null;
  wordlists: WordlistDto[] | null = null;

  @ViewChild('addWordlistComponent')
  addWordlistComponent: AddWordlistComponent | undefined = undefined;

  @ViewChild('uploadWordlistComponent')
  uploadWordlistComponent: UploadWordlistComponent | undefined = undefined;

  faPen = faPen;
  faX = faX;
  faFilterCircleXmark = faFilterCircleXmark;
  faFileLines = faFileLines;

  selectedWordlist: WordlistDto | null = null;
  addWordlistModalVisible = false;
  uploadWordlistModalVisible = false;
  updateWordlistInfoModalVisible = false;

  wordlistTypes: string[] = [];

  wordlistMenuItems: MenuItem[] = [
    {
      id: 'add',
      label: 'Adicionar',
      icon: 'pi pi-fw pi-plus',
      items: [
        {
          id: 'add-from-local-file',
          label: 'De arquivo local',
          icon: 'pi pi-fw pi-file color-good',
          command: (e) => this.openAddWordlistModal(),
        },
        {
          id: 'upload-file',
          label: 'Enviar (remoto)',
          icon: 'pi pi-fw pi-upload color-good',
          command: (e) => this.openUploadWordlistModal(),
        },
      ],
    },
    {
      id: 'delete',
      label: 'Excluir',
      icon: 'pi pi-fw pi-trash',
      items: [
        {
          id: 'delete-not-found',
          label: 'Com arquivos ausentes',
          icon: 'pi pi-fw pi-trash color-bad',
          command: (e) => this.confirmDeleteNotFound(),
        },
      ],
    },
  ];

  constructor(
    private wordlistService: WordlistService,
    private settingsService: SettingsService,
    private confirmationService: ConfirmationService,
    private messageService: MessageService,
  ) {}

  ngOnInit(): void {
    this.settingsService.getEnvironmentSettings().subscribe((envSettings) => {
      this.envSettings = envSettings;
      this.wordlistTypes = envSettings.wordlistTypes.map((t) => t.name);
      this.refreshWordlists();
    });
  }

  refreshWordlists() {
    if (this.envSettings === null) return;

    this.wordlistService.getAllWordlists().subscribe((wordlists) => {
      this.wordlists = wordlists;
    });
  }

  openAddWordlistModal() {
    this.addWordlistComponent?.reset();
    this.addWordlistModalVisible = true;
  }

  openUploadWordlistModal() {
    this.uploadWordlistComponent?.reset();
    this.uploadWordlistModalVisible = true;
  }

  openUpdateWordlistInfoModal(wordlist: WordlistDto) {
    this.selectedWordlist = wordlist;
    this.updateWordlistInfoModalVisible = true;
  }

  createWordlist(wordlist: CreateWordlistDto) {
    this.wordlistService.createWordlist(wordlist).subscribe((resp) => {
      this.messageService.add({
        severity: 'success',
        summary: 'Adicionado',
        detail: `Lista de palavras ${resp.name} foi adicionada`,
      });
      this.uploadWordlistModalVisible = false;
      this.addWordlistModalVisible = false;
      this.refreshWordlists();
    });
  }

  updateWordlistInfo(updated: UpdateWordlistInfoDto) {
    this.wordlistService.updateWordlistInfo(updated).subscribe((resp) => {
      this.messageService.add({
        severity: 'success',
        summary: 'Atualizado',
        detail: `Lista de palavras ${resp.name} foi atualizada`,
      });
      this.updateWordlistInfoModalVisible = false;
      this.refreshWordlists();
    });
  }

  confirmDeleteWordlist(wordlist: WordlistDto) {
    this.confirmationService.confirm({
      message: `Além de excluir a lista de palavras, você também
      deseja excluir o arquivo que ela referencia do disco? O arquivo
      original será permanentemente excluído do disco.`,
      header: 'Também excluir o arquivo?',
      acceptLabel: 'Sim, excluir o arquivo',
      rejectLabel: 'Não, apenas a lista de palavras',
      icon: 'pi pi-exclamation-triangle',
      accept: () => this.deleteWordlist(wordlist, true),
      reject: () => this.deleteWordlist(wordlist, false),
    });
  }

  deleteWordlist(wordlist: WordlistDto, alsoDeleteFile: boolean) {
    this.wordlistService.deleteWordlist(wordlist.id, alsoDeleteFile).subscribe((resp) => {
      this.messageService.add({
        severity: 'success',
        summary: 'Excluído',
        detail: `Lista de palavras ${wordlist.name} foi excluída${alsoDeleteFile ? ', junto com seu arquivo' : ''}`,
      });
      this.refreshWordlists();
    });
  }

  confirmDeleteNotFound() {
    this.confirmationService.confirm({
      message: `Você está prestes a excluir todas as listas de palavras que referenciam 
      um arquivo que não pode mais ser encontrado (por exemplo, foi excluído).
      Tem certeza de que deseja continuar?`,
      header: 'Confirmação',
      icon: 'pi pi-exclamation-triangle',
      accept: () => this.deleteNotFound(),
    });
  }

  deleteNotFound() {
    this.wordlistService.deleteNotFoundWordlists().subscribe((resp) => {
      this.messageService.add({
        severity: 'success',
        summary: 'Excluído',
        detail: `${resp.count} listas de palavras foram excluídas do banco de dados`,
      });
      this.refreshWordlists();
    });
  }
}
