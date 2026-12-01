# ADR-0004: Postcode lookup with postcodes.io

- **Status:** accepted
- **Date:** 2026-12-01

## Context

Parents add approved places in the portal by name and postcode (US-17). To plan a journey, the API needs coordinates for that postcode. Until now the mobile app turned postcodes into made-up points in Birmingham, so journeys started or ended in the wrong place. The budget is zero.

## Options considered

1. **postcodes.io.** Free and open source, no account or API key, built on ONS and Ordnance Survey open data. Returns latitude, longitude, ward and district. Public service, so availability is not guaranteed; it can be self-hosted from its open data if needed.
2. **Google Geocoding API.** Accurate, but needs a billing account with a card.
3. **OpenStreetMap Nominatim.** Free, but the public server's usage policy limits automated use, and postcode results are less reliable for UK postcodes.

## Decision

Use **postcodes.io**, called from the API (never from the apps), behind a `PostcodeLookup` interface so it can be replaced or self-hosted later. Only the postcode is sent; nothing about the child or parent.

## Consequences

- Places are stored with real coordinates and a readable area ("Lozells, Birmingham B19 2EP").
- An unknown postcode is rejected when the parent saves the place, not later when the child plans a trip.
- If postcodes.io is down, adding a place fails with a clear message; existing places keep working.
- Postcode data is under the Open Government Licence and needs attribution, like the bus data (ADR-0002).
