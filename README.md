# nobetecza

Official JavaScript SDK for the [NobetEcza API](https://nobetecza.com) — on-duty pharmacy data for all 81 Turkish provinces.

## Installation

```bash
npm install nobetecza
```

Requires Node.js 18+.

## Quick Start

```js
const NobeteczaClient = require('nobetecza');

const client = new NobeteczaClient('necz_YOUR_API_KEY');

const result = await client.getOnDuty('istanbul', 'kadikoy');
console.log(result.data);
```

Get your API key at [nobetecza.com](https://nobetecza.com).

## Methods

| Method | Description |
|--------|-------------|
| `getCities()` | List all 81 cities |
| `getDistricts(il)` | List districts of a city |
| `getOnDuty(il, ilce?)` | Today's on-duty pharmacies |
| `getNearby(lat, lng, radius?)` | Nearby on-duty pharmacies by location |
| `searchPharmacy(q, il?)` | Search pharmacies by name |
| `getPharmacy(id)` | Pharmacy detail and duty stats |
| `listPharmacies(options?)` | Paginated pharmacy list with duty flag |

## Usage Examples

### Get on-duty pharmacies in a district

```js
const result = await client.getOnDuty('istanbul', 'kadikoy');
// result.data → array of pharmacies
// result.tarih → date string
// result.onceki_gun → true if yesterday's data is returned
```

### Find nearby pharmacies by GPS

```js
const result = await client.getNearby(41.0082, 28.9784, 3000);
// result.data → sorted by distance, includes .mesafe (meters)
```

### Search by name

```js
const result = await client.searchPharmacy('merkez', 'ankara');
```

### Paginated list with duty flag

```js
const result = await client.listPharmacies({ il: 'istanbul', page: 1, limit: 20 });
// result.data[].nobetci → true/false
```

## Error Handling

```js
const { NobeteczaError } = NobeteczaClient;

try {
  const result = await client.getOnDuty('istanbul');
} catch (err) {
  if (err instanceof NobeteczaError) {
    console.error(err.code, err.statusCode, err.message);
  }
}
```

## Links

- [API Documentation](https://nobetecza.com/docs)
- [Integration Guide](https://nobetecza.com/entegrasyon)
- [npm Package](https://www.npmjs.com/package/nobetecza)

## License

MIT
