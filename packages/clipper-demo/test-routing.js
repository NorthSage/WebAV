// using global fetch

async function testRouting() {
  console.log('--- TEST 1: STORAGE (Upload) ---');
  // Emulate Alpha URL which triggers the redirect to rest.fal.ai
  const storageTarget =
    'https://rest.alpha.fal.ai/storage/upload/initiate?storage_type=fal-cdn-v3';

  try {
    const res1 = await fetch('http://localhost:5173/api/fal/proxy', {
      method: 'POST',
      headers: {
        'x-fal-target-url': storageTarget,
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        file_name: 'test.mp3',
        content_type: 'audio/mpeg',
      }),
    });
    console.log('Storage Status:', res1.status);
    // 200/201 = Success (if we had key), 401 = Auth Required (Target reached), 404 = Wrong Target
    if (res1.status === 404 && (await res1.text()).includes('Application')) {
      console.error('FAIL: Storage routed to Alpha (404 Not Found)');
    } else if (res1.status === 404) {
      console.error('FAIL: Storage 404 Generic');
    } else {
      console.log(
        'PASS: Storage routed correctly (Status ' + res1.status + ')',
      );
    }
  } catch (e) {
    console.error('Storage Req Failed', e.message);
  }

  console.log('\n--- TEST 2: QUEUE (Inference) ---');
  // Emulate Queue URL
  const queueTarget = 'https://queue.fal.run/fal-ai/whisper';

  try {
    const res2 = await fetch('http://localhost:5173/api/fal/proxy', {
      method: 'POST',
      headers: {
        'x-fal-target-url': queueTarget,
        'content-type': 'application/json',
      },
      body: JSON.stringify({ audio_url: 'http://example.com/audio.mp3' }),
    });
    console.log('Queue Status:', res2.status);
    // 404 from queue often means "endpoint not found" but "Application not found" is specific.
    // Queue usually returns 401 if no key, or 400 if bad body.
    if (res2.status !== 404) {
      console.log('PASS: Queue routed correctly (Status ' + res2.status + ')');
    } else {
      console.log('WARN: Queue returned 404. Let check body.');
      console.log(await res2.text());
    }
  } catch (e) {
    console.error('Queue Req Failed', e.message);
  }
}

testRouting();
