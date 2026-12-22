# Lecții

- Nu pune `shift()`/efecte secundare într-un callback de `findIndex`/`filter`: se apelează pentru mai multe elemente (bug prins de testul de fundal; imaginea nu apărea ~12% din încărcări).
- În testele jsdom cu mai multe `<script>` inline, așteaptă `DOMContentLoaded` înainte să citești starea paginii.
- Compară în teste valori din fereastra jsdom prin JSON, nu cu `deepEqual` (prototipuri diferite).
- Testele pe valori numerice folosesc toleranță relativă: una absolută (1e-6) a ascuns rotunjirea greșită a transformărilor mici.
