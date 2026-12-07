
const BACKUP_STORES = [
  'products',
  'categories',
  'customers',
  'invoices',
  'kv'
];

const makeBackup = async () => {
  const data = {
    v: 1,
    app: 'visit',
    createdAt: Date.now()
  };

  for (const store of BACKUP_STORES) {
    data[store] = await V.db.all(store);
  }

  return data;
};

const saveBackupFile = (blob, filename) => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');

  a.href = url;
  a.download = filename;
  a.style.display = 'none';

  document.body.append(a);
  a.click();
  a.remove();

  setTimeout(() => URL.revokeObjectURL(url), 30000);
};

V.backup = async () => {
  try {
    const data = await makeBackup();

    const blob = new Blob(
      [JSON.stringify(data, null, 2)],
      { type: 'application/json' }
    );

    const filename =
      'visit-backup-' + V.today() + '.json';

    const file = new File(
      [blob],
      filename,
      { type: 'application/json' }
    );

    if (
      navigator.share &&
      (!navigator.canShare ||
       navigator.canShare({ files: [file] }))
    ) {
      await navigator.share({
        files: [file],
        title: 'پشتیبان ویزیت'
      });
    } else {
      saveBackupFile(blob, filename);
    }

    V.S.set.lastBackup = Date.now();
    await V.set();

    V.toast('پشتیبان با موفقیت آماده شد');

    if (V.view === 'home') V.render();

  } catch (error) {
    if (error.name === 'AbortError') return;

    console.error(error);
    V.toast('گرفتن پشتیبان ناموفق بود');
  }
};

V.restore = () => {
  const picker = document.createElement('input');

  picker.type = 'file';
  picker.accept = '.json,application/json';

  picker.onchange = async () => {
    const file = picker.files && picker.files[0];

    if (!file) return;

    try {
      const data = JSON.parse(await file.text());

      if (
        !data ||
        data.v !== 1 ||
        !BACKUP_STORES.every(
          store => Array.isArray(data[store])
        )
      ) {
        throw new Error('Invalid backup');
      }

      for (const store of BACKUP_STORES) {
        const key = store === 'kv' ? 'k' : 'id';

        if (!data[store].every(item =>
          item &&
          typeof item === 'object' &&
          !Array.isArray(item) &&
          item[key] !== undefined &&
          item[key] !== null
        )) {
          throw new Error('Invalid records');
        }
      }

      if (!confirm(
        'اطلاعات فعلی با اطلاعات فایل پشتیبان جایگزین می‌شود. ادامه می‌دهی؟'
      )) return;

      await new Promise((resolve, reject) => {
        const tx = V.db.d.transaction(
          BACKUP_STORES,
          'readwrite'
        );

        tx.oncomplete = resolve;

        tx.onerror = () =>
          reject(tx.error || new Error('Restore failed'));

        tx.onabort = () =>
          reject(tx.error || new Error('Restore aborted'));

        for (const store of BACKUP_STORES) {
          const objectStore = tx.objectStore(store);

          objectStore.clear();

          for (const item of data[store]) {
            objectStore.put(item);
          }
        }
      });

      alert('بازیابی اطلاعات با موفقیت انجام شد.');
      location.reload();

    } catch (error) {
      console.error(error);
      V.toast('فایل پشتیبان نامعتبر است یا بازیابی انجام نشد');
    }
  };

  picker.click();
};
