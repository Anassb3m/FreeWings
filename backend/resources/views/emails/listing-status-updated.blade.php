<x-mail::message>
# {{ __('mail.listing.heading') }}

{!! __('mail.listing.reviewed', ['type' => $listingType, 'name' => $listingName]) !!}

**{{ __('mail.labels.new_status') }}** {{ __("mail.statuses.{$newStatus}") }}

@if($newStatus === 'active' || $newStatus === 'published')
{{ __('mail.listing.published_note') }}
@else
{!! __('mail.listing.rejected_note', ['status' => $newStatus]) !!}
@endif

<x-mail::button :url="config('app.frontend_url', config('app.url')) . '/dashboard/pro'">
{{ __('mail.listing.button') }}
</x-mail::button>

{{ __('mail.listing.thanks') }}

— {{ __('mail.team') }}
</x-mail::message>
