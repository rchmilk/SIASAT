<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Pastikan seluruh tabel memakai InnoDB (transaksi, foreign key, row lock).
     */
    public function up(): void
    {
        if (DB::getDriverName() !== 'mysql') {
            return;
        }

        $database = DB::getDatabaseName();
        $tables = DB::table('information_schema.tables')
            ->select('TABLE_NAME', 'ENGINE')
            ->where('TABLE_SCHEMA', $database)
            ->where('TABLE_TYPE', 'BASE TABLE')
            ->get();

        foreach ($tables as $table) {
            if (strcasecmp((string) $table->ENGINE, 'InnoDB') !== 0) {
                DB::statement('ALTER TABLE `'.$table->TABLE_NAME.'` ENGINE=InnoDB');
            }
        }
    }

    public function down(): void
    {
        // Tidak dikembalikan ke MyISAM: InnoDB adalah engine baku aplikasi.
    }
};
