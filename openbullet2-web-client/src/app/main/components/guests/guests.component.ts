import { Component, OnInit } from '@angular/core';
import { faFilterCircleXmark, faKey, faPen, faPlus, faUsers, faX } from '@fortawesome/free-solid-svg-icons';
import { ConfirmationService, MessageService } from 'primeng/api';
import { CreateGuestDto } from '../../dtos/guest/create-guest.dto';
import { GuestDto } from '../../dtos/guest/guest.dto';
import { UpdateGuestInfoDto } from '../../dtos/guest/update-guest-info.dto';
import { UpdateGuestPasswordDto } from '../../dtos/guest/update-guest-password.dto';
import { GuestService } from '../../services/guest.service';

@Component({
  selector: 'app-guests',
  templateUrl: './guests.component.html',
  styleUrls: ['./guests.component.scss'],
})
export class GuestsComponent implements OnInit {
  guests: GuestDto[] | null = null;
  faPen = faPen;
  faKey = faKey;
  faFilterCircleXmark = faFilterCircleXmark;
  faX = faX;
  faPlus = faPlus;
  faUsers = faUsers;

  selectedGuest: GuestDto | null = null;

  createGuestModalVisible = false;
  updateGuestInfoModalVisible = false;
  updateGuestPasswordModalVisible = false;

  constructor(
    private guestService: GuestService,
    private confirmationService: ConfirmationService,
    private messageService: MessageService,
  ) {}

  ngOnInit(): void {
    this.refreshGuests();
  }

  refreshGuests() {
    this.guestService.getAllGuests().subscribe((guests) => {
      this.guests = guests;
    });
  }

  openUpdateGuestInfoModal(guest: GuestDto) {
    this.selectedGuest = guest;
    this.updateGuestInfoModalVisible = true;
  }

  openUpdateGuestPasswordModal(guest: GuestDto) {
    this.selectedGuest = guest;
    this.updateGuestPasswordModalVisible = true;
  }

  openCreateGuestModal() {
    this.createGuestModalVisible = true;
  }

  createGuest(guest: CreateGuestDto) {
    this.guestService.createGuest(guest).subscribe((resp) => {
      this.messageService.add({
        severity: 'success',
        summary: 'Criado',
        detail: `Convidado ${resp.username} foi criado`,
      });
      this.createGuestModalVisible = false;
      this.refreshGuests();
    });
  }

  updateGuestInfo(guest: UpdateGuestInfoDto) {
    this.guestService.updateGuestInfo(guest).subscribe((resp) => {
      this.messageService.add({
        severity: 'success',
        summary: 'Atualizado',
        detail: `Convidado ${resp.username} foi atualizado`,
      });
      this.updateGuestInfoModalVisible = false;
      this.refreshGuests();
    });
  }

  updateGuestPassword(guest: UpdateGuestPasswordDto) {
    this.guestService.updateGuestPassword(guest).subscribe((resp) => {
      this.messageService.add({
        severity: 'success',
        summary: 'Senha atualizada',
        detail: `Senha de ${resp.username} foi alterada`,
      });
      this.updateGuestPasswordModalVisible = false;
      this.refreshGuests();
    });
  }

  deleteGuest(guest: GuestDto) {
    this.guestService.deleteGuest(guest.id).subscribe((resp) => {
      this.messageService.add({
        severity: 'success',
        summary: 'Excluído',
        detail: `Convidado ${guest.username} foi excluído`,
      });
      this.refreshGuests();
    });
  }

  confirmDeleteGuest(guest: GuestDto) {
    this.confirmationService.confirm({
      message: `Você está prestes a excluir o usuário convidado ${guest.username}. 
      Tem certeza de que deseja continuar?`,
      header: 'Confirmação',
      icon: 'pi pi-exclamation-triangle',
      accept: () => this.deleteGuest(guest),
    });
  }
}
