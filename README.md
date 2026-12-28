This project contains a Next.js client and a NestJS API.

Project creation commands:
- `npx create-next-app@latest apps/online-text-projector-client --use-npm --ts --tailwind --src-dir --app --eslint --disable-git --react-compiler --import-alias "@/*"`
- `nest new apps/onlineTextProjectorApi --skip-git -l TS --package-manager npm`

# Getting started

## API regression tests

The API uses MariaDB/MySQL for users and JWT records, and MongoDB for songs. Its end-to-end suite exercises both stores through HTTP instead of mocking repositories. From the repository root, run:

```powershell
npm run apps:api:test:e2e:docker
```

This command creates isolated test containers on ports `3307` (MariaDB) and `27019` (MongoDB), applies the existing SQL schema, loads fixed fixtures, runs the e2e suite, and removes only the test containers and their volumes afterward. Docker Desktop and the API's npm dependencies must be available. The fixture account is `regression.member@example.test` / `TestPassword!1234`; use it only in this local test setup.

The e2e suite calls the API at `http://127.0.0.1:3101/api/v1`. If you run `npm run test:e2e` directly instead of using the one-command script, you must start both test databases and the API with the same test environment first.

The one-command script is recommended because it sets those variables, starts and stops the API process, and cleans up the test stack.

When adding a regression test, reproduce a behavior that matters to a client: send an HTTP request with Supertest, then assert its status code and relevant response fields. Keep tests independent by using the fixed test fixtures or by creating and cleaning up records they own; never point the suite at development or production databases. Unit tests (`npm test`) are useful for individual services and guards, while e2e tests catch wiring, configuration, persistence, and HTTP-contract regressions across real modules.

### API unit tests

Run the API's unit tests from its directory; these tests use mocks and do not need Docker:

```powershell
cd .\apps\online-text-projector-api
npm test -- --runInBand
```

Unit tests belong with their feature, under paths such as `src/module/users/test` or `src/module/song/test`. Arrange a test by giving the Nest testing module a mock for each constructor dependency, call one method, then assert the result and the mock calls. For SQL repositories, use `getRepositoryToken(Entity)`; for Mongoose models, use `getModelToken(Model.name)`. Existing examples are `src/module/users/test/user.service.spec.ts` and `src/module/song/test/song.service.spec.ts`.

To run just the song service tests, use:

```powershell
npm test -- --runInBand song.service.spec.ts
```

## Initialize the development databases

You need Docker Compose and Node.js/npm. Run the following commands from the repository root.

Start the local MariaDB and MongoDB containers:

```powershell
docker compose -f .\apps\online-text-projector-api\docker\dev\docker-compose.yml up -d
docker compose -f .\apps\online-text-projector-api\docker\dev\docker-compose.yml ps
```

The Compose file publishes MariaDB at `localhost:3306` and MongoDB at `localhost:27018`. The development MongoDB credentials in this file are `root` / `Test1234`; use them only for local development. The database creation and initial migration steps below are for a fresh database and should only be run once. `createDB.sql` creates the dev, test, and prod MariaDB databases.

Create the MariaDB databases:

```powershell
Get-Content -Raw .\apps\online-text-projector-api\src\database\other\createDB.sql | docker exec -i local-db mariadb -uroot
```

Apply the initial MariaDB schema to the development database:

```powershell
Get-Content -Raw .\apps\online-text-projector-api\src\database\migrations\InitialSchema.sql | docker exec -i local-db mariadb -uroot otp_database_dev
```

Create the MongoDB `songs` collection by running the supplied initialization script:

```powershell
Get-Content -Raw .\apps\online-text-projector-api\src\database\mongo\dev_db_create.js | docker exec -i local-mongo mongosh --username root --password Test1234 --authenticationDatabase admin otpcontentdev
```

MongoDB only uses `MONGO_INITDB_ROOT_USERNAME` and `MONGO_INITDB_ROOT_PASSWORD` when it initializes an empty data volume. If authentication fails on a previously used volume, the root password stored in that volume may differ from the value in Compose; restarting the container or changing the Compose value will not update it. Keep using the existing database credentials if its data must be preserved. Only remove the MongoDB volume and initialize it again if you have confirmed its data can be discarded.

The named Docker volumes preserve database data when the containers are stopped. To stop the containers without deleting their data:

```powershell
docker compose -f .\apps\online-text-projector-api\docker\dev\docker-compose.yml down
```

## Configure and run the API

Create `apps/online-text-projector-api/.env.development` (this file is ignored by Git) with the local database settings:

```dotenv
DB_TYPE=mysql
DB_HOST=localhost
DB_PORT=3306
DB_USERNAME=root
DB_PASSWORD=
DB_NAME=otp_database_dev

MONGO_HOST=localhost
MONGO_PORT=27018
MONGO_USERNAME=root
MONGO_PASSWORD=Test1234
MONGO_DB_NAME=otpcontentdev
```

Install the API dependencies and start it in a terminal:

```powershell
cd .\apps\online-text-projector-api
npm install
npm run start:dev
```

## Seed development data

Keep the API's `.env.development` settings in place. Run each seeder from the repository root in a separate terminal; the root scripts set `NODE_ENV=development` and invoke the corresponding API script.

Create a user interactively (username, email, password, and permission):

```powershell
npm run apps:api:seed:users:dev
```

To seed songs, put one or more JSON files containing arrays of song records in `apps/online-text-projector-api/src/seeders/song/data`, then run:

```powershell
npm run apps:api:seed:songs:dev
```

Successfully processed song files are moved to `src/seeders/song/data/archive`; files left in the data directory can be tried again. See [the song seeder](./apps/online-text-projector-api/src/seeders/song/song.seeder.ts) for the expected song fields and validation rules.

## Linux users

Run these Bash commands from the repository root. Create the same `apps/online-text-projector-api/.env.development` file shown above before starting the API.

Start the containers and initialize both databases:

```bash
docker compose -f apps/online-text-projector-api/docker/dev/docker-compose.yml up -d
docker compose -f apps/online-text-projector-api/docker/dev/docker-compose.yml ps

docker exec -i local-db mariadb -uroot < apps/online-text-projector-api/src/database/other/createDB.sql
docker exec -i local-db mariadb -uroot otp_database_dev < apps/online-text-projector-api/src/database/migrations/InitialSchema.sql
docker exec -i local-mongo mongosh --username root --password Test1234 --authenticationDatabase admin otpcontentdev < apps/online-text-projector-api/src/database/mongo/dev_db_create.js
```

Install the API dependencies, then run the API or seeders from the repository root:

```bash
(cd apps/online-text-projector-api && npm install)

npm run apps:api:start:dev
npm run apps:api:seed:users:dev
npm run apps:api:seed:songs:dev
```

The user seeder is interactive. For the song seeder, add JSON array files to `apps/online-text-projector-api/src/seeders/song/data` first. Do not run the API and a seeder simultaneously if they will modify the same data.
