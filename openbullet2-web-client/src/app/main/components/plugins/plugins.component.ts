import { Component, OnInit } from '@angular/core';
import { faFilterCircleXmark, faKey, faPlus, faPuzzlePiece, faX } from '@fortawesome/free-solid-svg-icons';
import { ConfirmationService, MessageService } from 'primeng/api';
import { PluginDto } from '../../dtos/plugin/plugin.dto';
import { PluginService } from '../../services/plugin.service';

@Component({
  selector: 'app-plugins',
  templateUrl: './plugins.component.html',
  styleUrls: ['./plugins.component.scss'],
})
export class PluginsComponent implements OnInit {
  plugins: PluginDto[] | null = null;
  faFilterCircleXmark = faFilterCircleXmark;
  faKey = faKey;
  faX = faX;
  faPlus = faPlus;
  faPuzzlePiece = faPuzzlePiece;

  addPluginModalVisible = false;

  constructor(
    private pluginService: PluginService,
    private confirmationService: ConfirmationService,
    private messageService: MessageService,
  ) {}

  ngOnInit(): void {
    this.refreshPlugins();
  }

  refreshPlugins() {
    this.pluginService.getAllPlugins().subscribe((plugins) => {
      this.plugins = plugins;
    });
  }

  openAddPluginModal() {
    this.addPluginModalVisible = true;
  }

  addPlugin(file: File) {
    this.pluginService.addPlugin(file).subscribe((resp) => {
      this.messageService.add({
        severity: 'success',
        summary: 'Adicionado',
        detail: `Plugin ${file.name} foi adicionado`,
      });
      this.addPluginModalVisible = false;
      this.refreshPlugins();
    });
  }

  deletePlugin(plugin: PluginDto) {
    this.pluginService.deletePlugin(plugin.name).subscribe((resp) => {
      this.messageService.add({
        severity: 'success',
        summary: 'Excluído',
        detail: `Plugin ${plugin.name} foi excluído`,
      });
      this.refreshPlugins();
    });
  }

  confirmDeletePlugin(plugin: PluginDto) {
    this.confirmationService.confirm({
      message: `Você está prestes a excluir o plugin ${plugin.name}. Tem certeza de que deseja continuar?`,
      header: 'Confirmação',
      icon: 'pi pi-exclamation-triangle',
      accept: () => this.deletePlugin(plugin),
    });
  }
}
