import { Component, afterNextRender, inject, signal } from '@angular/core';
import { FormField, FormRoot, form, maxLength, required } from '@angular/forms/signals';
import { RouterLink } from '@angular/router';
import { TranslateDirective } from '@wawjs/ngx-translate';
import { ContactService } from '../../feature/contact/contact.service';
import { localToday, requiredText } from '../../feature/contact/form.utils';
import { companyProfile } from '../../feature/company/company.data';

type BookingKind = 'τραπέζι' | 'δωμάτιο' | 'Σπα';

interface BookingRequest {
	kind: BookingKind;
	phone: string;
	name: string;
	guests: string;
	date: string;
	time: string;
	comment: string;
}

interface BookingOption {
	value: BookingKind;
	label: string;
	icon: string;
	route: string;
	description: string;
}

const initialBookingRequest = (phone = ''): BookingRequest => ({
	kind: 'τραπέζι',
	phone,
	name: '',
	guests: '',
	date: '',
	time: '',
	comment: '',
});

@Component({
	imports: [FormField, FormRoot, RouterLink, TranslateDirective],
	templateUrl: './book.component.html',
	styleUrl: './book.component.scss',
})
export class BookComponent {
	private readonly _contactService = inject(ContactService);

	protected readonly bookingOptions: BookingOption[] = [
		{
			value: 'τραπέζι',
			label: 'Τραπέζι',
			icon: 'restaurant',
			route: '/menu',
			description: 'Κλείστε τραπέζι και δείτε τα πιάτα πριν την επίσκεψή σας.',
		},
		{
			value: 'δωμάτιο',
			label: 'Δωμάτιο',
			icon: 'hotel',
			route: '/rooms',
			description: 'Ρωτήστε για διαθέσιμα δωμάτια και υπηρεσίες επισκεπτών.',
		},
		{
			value: 'Σπα',
			label: 'Σπα',
			icon: 'spa',
			route: '/spa',
			description: 'Προγραμματίστε επίσκεψη wellness, μασάζ, σάουνα ή χρόνο αποκατάστασης.',
		},
	];
	protected readonly submittedRequest = signal<BookingRequest | null>(null);
	protected readonly submitMessage = signal('');
	protected readonly submitError = signal('');
	protected readonly company = companyProfile;
	protected readonly bookingRequest = signal(
		initialBookingRequest(this._contactService.getSavedPhone()),
	);
	protected readonly bookingForm = form(
		this.bookingRequest,
		(path) => {
			required(path.phone, { message: 'Απαιτείται αριθμός τηλεφώνου' });
			requiredText(path.phone, 'Απαιτείται αριθμός τηλεφώνου');
			maxLength(path.comment, 3000);
		},
		{
			name: 'booking',
			submission: {
				action: async () => {
					await this._contactService.submit({
						request: this.bookingRequest(), submittedRequest: this.submittedRequest,
						submitMessage: this.submitMessage, submitError: this.submitError,
						normalize: request => this._normalizeRequest(request), message: request => this._buildMessage(request),
						successMessage: 'Το αίτημα αποθηκεύτηκε', errorMessage: 'Δεν ήταν δυνατή η αποστολή του αιτήματος. Δοκιμάστε ξανά ή καλέστε μας.',
						requestType: 'booking',
					});
					return null;
				},
				onInvalid: (field) => {
					field.phone().focusBoundControl();
				},
			},
		},
	);

	/** The earliest date to pick; set in the browser so a prerendered page never keeps the build date. */
	protected readonly today = signal('');

	constructor() {
		afterNextRender(() => this.today.set(localToday()));
	}

	private _buildMessage(request: BookingRequest): string {
		return [
			'New booking request',
			`Type: ${this._bookingKindLabel(request.kind)}`,
			`Phone: ${request.phone}`,
			request.name ? `Name: ${request.name}` : '',
			request.date ? `Date: ${request.date}` : '',
			request.time ? `Time: ${request.time}` : '',
			request.guests ? `Guests: ${request.guests}` : '',
			request.comment ? `Comment: ${request.comment}` : '',
		]
			.filter(Boolean)
			.join('\n');
	}

	private _bookingKindLabel(kind: BookingKind): string {
		return this.bookingOptions.find((option) => option.value === kind)?.label ?? kind;
	}

	private _normalizeRequest(request: BookingRequest): BookingRequest {
		return {
			kind: request.kind,
			phone: request.phone.trim(),
			name: request.name.trim(),
			guests: request.guests.trim(),
			date: request.date.trim(),
			time: request.time.trim(),
			comment: request.comment.trim(),
		};
	}
}
