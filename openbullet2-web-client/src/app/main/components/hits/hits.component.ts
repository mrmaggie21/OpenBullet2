import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { faDatabase, faFilterCircleXmark, faPen, faX } from '@fortawesome/free-solid-svg-icons';
import * as moment from 'moment';
import { ConfirmationService, MenuItem, MessageService } from 'primeng/api';
import { saveFile } from 'src/app/shared/utils/files';
import { PagedList } from '../../dtos/common/paged-list.dto';
import { HitSortField } from '../../dtos/hit/hit-filters.dto';
import { HitDto } from '../../dtos/hit/hit.dto';
import { UpdateHitDto } from '../../dtos/hit/update-hit.dto';
import { EnvironmentSettingsDto } from '../../dtos/settings/environment-settings.dto';
import { HitService } from '../../services/hit.service';
import { SettingsService } from '../../services/settings.service';
import { UserService } from '../../services/user.service';

@Component({
  selector: 'app-hits',
  templateUrl: './hits.component.html',
  styleUrls: ['./hits.component.scss'],
})
export class HitsComponent implements OnInit {
  envSettings: EnvironmentSettingsDto | null = null;
  hits: PagedList<HitDto> | null = null;
  rowCount = 10;

  faPen = faPen;
  faX = faX;
  faDatabase = faDatabase;
  faFilterCircleXmark = faFilterCircleXmark;

  searchTerm = '';
  selectedHitTypes: string[] = [];
  hitTypes: string[] = ['SUCCESS', 'NONE'];

  configName = 'anyConfig';
  configNames: string[] = ['anyConfig'];

  sortBy: HitSortField = HitSortField.Date;
  sortDescending = true;

  rangeDates: Date[] = [moment().subtract(7, 'days').toDate(), moment().endOf('day').toDate()];

  selectedHit: HitDto | null = null;
  updateHitModalVisible = false;

  hitMenuItems: MenuItem[] = [
    {
      id: 'edit',
      label: 'Editar',
      icon: 'pi pi-fw pi-pencil',
      items: [
        {
          id: 'edit-filtered-hits',
          label: 'Hits filtrados',
          icon: 'pi pi-fw pi-filter-fill',
          items: [
            {
              id: 'copy-filtered-hits',
              label: 'Copiar com formato',
              icon: 'pi pi-fw pi-copy color-accent-light',
              items: [], // This array is filled at runtime
            },
            {
              id: 'export-filtered-hits',
              label: 'Exportar com formato',
              icon: 'pi pi-fw pi-file-export color-accent-light',
              items: [], // This array is filled at runtime
            },
            {
              id: 'send-filtered-hits-to-recheck',
              label: 'Enviar para rechecar',
              icon: 'pi pi-fw pi-arrow-right color-accent-light',
              command: (e) => this.sendToRecheck(),
            },
            {
              id: 'delete-filtered-hits',
              label: 'Excluir',
              icon: 'pi pi-fw pi-trash color-bad',
              command: (e) => this.deleteFilteredHits(),
            },
          ],
        },
      ],
    },
    {
      id: 'delete',
      label: 'Excluir',
      icon: 'pi pi-fw pi-trash',
      items: [
        {
          id: 'purge-hits',
          label: 'Limpar todos os hits',
          icon: 'pi pi-fw pi-trash color-bad',
          visible: this.userService.isAdmin(),
          command: (e) => this.confirmPurgeHits(),
        },
        {
          id: 'delete-duplicate-hits',
          label: 'Duplicados',
          icon: 'pi pi-fw pi-trash color-bad',
          command: (e) => this.deleteDuplicateHits(),
        },
      ],
    },
  ];

  constructor(
    private settingsService: SettingsService,
    private hitService: HitService,
    private confirmationService: ConfirmationService,
    private messageService: MessageService,
    private userService: UserService,
    private activatedRoute: ActivatedRoute,
    private router: Router,
  ) { }

  ngOnInit(): void {
    this.activatedRoute.queryParams.subscribe((params) => {
      this.searchTerm = params['searchTerm'] ?? '';
      this.selectedHitTypes = (params['hitTypes'] as string)?.split(',') ?? [];
      this.configName = params['configName'] ?? 'anyConfig';
      this.rangeDates = [
        moment(params['minDate'] ?? moment().subtract(7, 'days').toISOString()).toDate(),
        moment(params['maxDate'] ?? moment().endOf('day').toISOString()).toDate(),
      ];
      this.sortBy = params['sortBy'] ?? HitSortField.Date;
      this.sortDescending = params['sortDescending'] === 'true';

      this.settingsService.getEnvironmentSettings().subscribe((envSettings) => {
        this.envSettings = envSettings;
        this.hitTypes = ['SUCCESS', 'NONE', ...envSettings.customStatuses.map((cs) => cs.name)];

        // Update the "Export with format" menu items
        const exportMenuItems = envSettings.exportFormats.map((ef) => {
          return {
            label: ef.format.replace(/</g, '&lt;').replace(/>/g, '&gt;'),
            command: () => this.downloadHits(ef.format),
            styleClass: 'long-menu-item',
          };
        });

        // Update the "Copy" menu items
        const copyMenuItems = envSettings.exportFormats.map((ef) => {
          return {
            label: ef.format.replace(/</g, '&lt;').replace(/>/g, '&gt;'),
            command: () => this.copyHits(ef.format),
            styleClass: 'long-menu-item',
          };
        });

        this.hitMenuItems
          .find((i) => i.id === 'edit')!
          .items!.find((i) => i.id === 'edit-filtered-hits')!
          .items!.find((i) => i.id === 'export-filtered-hits')!.items = exportMenuItems;

        this.hitMenuItems
          .find((i) => i.id === 'edit')!
          .items!.find((i) => i.id === 'edit-filtered-hits')!
          .items!.find((i) => i.id === 'copy-filtered-hits')!.items = copyMenuItems;

        this.refreshHits();
      });

      this.hitService.getConfigNames().subscribe((configNames) => {
        this.configNames = ['anyConfig', ...configNames];
      });
    });
  }

  // TODO: Only call this when necessary, don't make double calls!
  refreshHits(
    pageNumber = 1,
    pageSize: number | null = null,
    sortBy: HitSortField = HitSortField.Date,
    sortDescending = true,
  ) {
    if (this.envSettings === null) return;

    // Update the URL with the new filters WITHOUT reloading the page
    // Do not add stuff to the URL if it's the default value
    window.history.replaceState(
      {},
      '',
      this.router
        .createUrlTree([], {
          relativeTo: this.activatedRoute,
          queryParams: {
            searchTerm: this.searchTerm === '' ? null : this.searchTerm,
            hitTypes: this.selectedHitTypes.length === 0 ? null : this.selectedHitTypes.join(','),
            configName: this.configName === 'anyConfig' ? null : this.configName,
            minDate: moment(this.rangeDates[0]).toISOString(),
            maxDate: moment(this.rangeDates[1]).toISOString(),
            sortBy: sortBy === HitSortField.Date ? null : sortBy,
            sortDescending: sortDescending ? 'true' : null,
          },
        })
        .toString(),
    );

    this.hitService
      .getHits({
        pageNumber,
        pageSize: pageSize ?? this.rowCount,
        searchTerm: this.searchTerm,
        types: this.selectedHitTypes.length === 0 ? null : this.selectedHitTypes.join(','),
        configName: this.configName === 'anyConfig' ? null : this.configName,
        minDate: this.rangeDates[0].toISOString(),
        maxDate: this.rangeDates[1].toISOString(),
        sortBy: sortBy,
        sortDescending: sortDescending,
      })
      .subscribe((hits) => {
        this.hits = hits;
      });
  }

  // biome-ignore lint/suspicious/noExplicitAny: The signature of the original event is any.
  lazyLoadHits(event: any) {
    this.refreshHits(
      Math.floor(event.first / event.rows) + 1,
      event.rows,
      event.sortField as HitSortField,
      event.sortOrder === -1,
    );
  }

  clearFilters() {
    this.searchTerm = '';
    this.selectedHitTypes = [];
    this.configName = 'anyConfig';
    this.rangeDates = [moment().subtract(7, 'days').toDate(), moment().endOf('day').toDate()];

    this.refreshHits();
  }

  // biome-ignore lint/suspicious/noExplicitAny: The signature of the original event is any.
  searchBoxKeyDown(event: any) {
    if (event.key === 'Enter') {
      this.refreshHits();
    }
  }

  deleteFilteredHits() {
    this.hitService
      .deleteHits({
        searchTerm: this.searchTerm,
        types: this.selectedHitTypes.length === 0 ? null : this.selectedHitTypes.join(','),
        minDate: this.rangeDates[0].toISOString(),
        maxDate: this.rangeDates[1].toISOString(),
        configName: this.configName === 'anyConfig' ? null : this.configName,
        sortBy: null,
        sortDescending: false,
      })
      .subscribe((resp) => {
        this.messageService.add({
          severity: 'success',
          summary: 'Deleted',
          detail: `${resp.count} hits were deleted from the database`,
        });
        this.refreshHits();
      });
  }

  deleteDuplicateHits() {
    this.hitService.deleteDuplicateHits().subscribe((resp) => {
      this.messageService.add({
        severity: 'success',
        summary: 'Excluído',
        detail: `${resp.count} hits foram excluídos do banco de dados`,
      });
      this.refreshHits();
    });
  }

  confirmPurgeHits() {
    this.confirmationService.confirm({
      message: `Você está prestes a limpar todos os hits do banco de dados,
      independentemente dos filtros que você definiu. Você terá zero hits após
      esta operação. Tem certeza de que deseja continuar?`,
      header: 'Confirmação',
      icon: 'pi pi-exclamation-triangle',
      accept: () => this.purgeHits(),
    });
  }

  purgeHits() {
    this.hitService.purgeHits().subscribe((resp) => {
      this.messageService.add({
        severity: 'success',
        summary: 'Excluído',
        detail: `Todos os ${resp.count} hits foram excluídos do banco de dados`,
      });
      this.refreshHits();
    });
  }

  downloadHits(format: string) {
    this.hitService
      .downloadHits(
        {
          searchTerm: this.searchTerm,
          types: this.selectedHitTypes.length === 0 ? null : this.selectedHitTypes.join(','),
          minDate: this.rangeDates[0].toISOString(),
          maxDate: this.rangeDates[1].toISOString(),
          configName: this.configName === 'anyConfig' ? null : this.configName,
          sortBy: null,
          sortDescending: false,
        },
        format,
      )
      .subscribe((resp) => saveFile(resp));
  }

  copyHits(format: string) {
    this.hitService
      .getFormattedHits(
        {
          searchTerm: this.searchTerm,
          types: this.selectedHitTypes.length === 0 ? null : this.selectedHitTypes.join(','),
          minDate: this.rangeDates[0].toISOString(),
          maxDate: this.rangeDates[1].toISOString(),
          configName: this.configName === 'anyConfig' ? null : this.configName,
          sortBy: null,
          sortDescending: false,
        },
        format,
      )
      .subscribe((resp) => {
        navigator.clipboard.writeText(resp.join('\n'));
        this.messageService.add({
          severity: 'success',
          summary: 'Copiado',
          detail: `${resp.length} hits foram copiados para a área de transferência`,
        });
      });
  }

  getTypeColor(type: string) {
    if (type === 'SUCCESS') {
      return 'yellowgreen';
    }

    if (type === 'NONE') {
      return '#7FFFD4';
    }

    // Check if there is a custom status
    if (this.envSettings !== null) {
      const customStatus = this.envSettings.customStatuses.find((cs) => cs.name === type);

      if (customStatus !== undefined) {
        return customStatus.color;
      }
    }

    return 'darkorange';
  }

  openUpdateHitModal(hit: HitDto) {
    this.selectedHit = hit;
    this.updateHitModalVisible = true;
  }

  confirmDeleteHit(hit: HitDto) {
    this.confirmationService.confirm({
      message: `Você está prestes a excluir o hit ${hit.data}. 
      Tem certeza de que deseja continuar?`,
      header: 'Confirmação',
      icon: 'pi pi-exclamation-triangle',
      accept: () => this.deleteHit(hit),
    });
  }

  deleteHit(hit: HitDto) {
    this.hitService.deleteHit(hit.id).subscribe((resp) => {
      this.messageService.add({
        severity: 'success',
        summary: 'Excluído',
        detail: `Hit ${hit.data} foi excluído`,
      });
      this.refreshHits();
    });
  }

  updateHit(updated: UpdateHitDto) {
    this.hitService.updateHit(updated).subscribe((resp) => {
      this.messageService.add({
        severity: 'success',
        summary: 'Atualizado',
        detail: `Hit ${resp.data} foi atualizado`,
      });
      this.updateHitModalVisible = false;
      this.refreshHits();
    });
  }

  sendToRecheck() {
    this.hitService
      .sendToRecheck({
        searchTerm: this.searchTerm,
        types: this.selectedHitTypes.length === 0 ? null : this.selectedHitTypes.join(','),
        minDate: this.rangeDates[0].toISOString(),
        maxDate: this.rangeDates[1].toISOString(),
        configName: this.configName === 'anyConfig' ? null : this.configName,
        sortBy: null,
        sortDescending: false,
      })
      .subscribe((resp) => {
        this.messageService.add({
          severity: 'success',
          summary: 'Enviado para rechecar',
          detail: 'O job de rechecagem foi criado com sucesso',
        });
        this.router.navigate([`/job/multi-run/${resp.jobId}`]);
      });
  }
}
