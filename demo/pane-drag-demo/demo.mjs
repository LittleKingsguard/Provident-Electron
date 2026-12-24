// demo/pane-drag-demo/demo.mjs — GENERATED FILE, DO NOT EDIT (D-118).
// The source is demo/pane-drag-demo/demo.ts (plus stub-view.ts) and every app module it imports from src/; the bundler is esbuild.
// Rebuild:  node demo/pane-drag-demo/build.mjs
// Verify:   node demo/pane-drag-demo/build.mjs --check
// The @source lines below are the bundle's PROVENANCE: one sha256 per input, sorted by path, plus the digest of the
// generated body itself. A source that moved, an import that appeared, or a hand-edited body makes --check exit 1
// and the suite's DB-1 row red.
// @generated-by demo/pane-drag-demo/build.mjs
// @source-count 119
// @body-sha256 0e5b0df1d87de108fc792db72735cb9769353a2ebe953ff25f062737e209e0e3
// @source 547e8ab0f4eb379923446566e4876164139398741d412116e333bf0fa7e530d2 demo/pane-drag-demo/build.mjs
// @source b6d243f4ee16061a333055125d803a4b5ceef5c116a9c6a71d17e3849dff8aa5 demo/pane-drag-demo/demo.ts
// @source e7f3564e5831beabef16930462d25d124e30ba710b9a34d1d81e4a8d5bdc5c9c demo/pane-drag-demo/stub-view.ts
// @source e4ab694c421fcabbcbc715623ec49bf125cf2451837c08d87edb477b7004ab35 node_modules/@auspicion/provident-storeroom-js-wasm/index.mjs
// @source 11818463fd81a1340d1ef01452ee2dcb4dad7705a69dc0856ef4432b9e2f8f5e node_modules/@auspicion/provident-storeroom-js-wasm/src/constraint-kernel.mjs
// @source 597de13e476f603be773e15d8515a51c5bf3b28ad415fb92700e2b132327ab21 node_modules/@auspicion/provident-storeroom-js-wasm/src/entry/addon-slot.mjs
// @source 2a563b0b631a0cbfadfb3ac1ef3c84c5b31cda6ed3f414cc1f5eb7ea8320d0bc node_modules/@auspicion/provident-storeroom-js-wasm/src/entry/carrier.mjs
// @source e17fe9833d7d33bfe7a96b6758952c594e6adcef1a6acb048c62e7a4565b5a6e node_modules/@auspicion/provident-storeroom-js-wasm/src/entry/class-decision.mjs
// @source 95b772fff50133531b98599f1222f55968320dd9fc88df229e1a32b5ac534aac node_modules/@auspicion/provident-storeroom-js-wasm/src/entry/class-instrument.mjs
// @source 53e1fd5c83674228af5c6b590661cd4e1b7714bfb523a4285f1fc9b8a98f35bf node_modules/@auspicion/provident-storeroom-js-wasm/src/entry/constraints.mjs
// @source 825931af83324336782c91b8da6c756bf92943229d9bf942d9496cb93b6ceeb2 node_modules/@auspicion/provident-storeroom-js-wasm/src/entry/delivery.mjs
// @source 90b9c2033004e9f73492d41ab600fd4cfce2432e06b89fa2bf14e463008ec87d node_modules/@auspicion/provident-storeroom-js-wasm/src/entry/frame.mjs
// @source 1fc38867dfbe87fe08841ebe0d34d4c15fabe53bdec756b7bc03b9bc222ecc01 node_modules/@auspicion/provident-storeroom-js-wasm/src/entry/instance.mjs
// @source a057359d539210e105c4e8356fc722713bf07371368a601e1f3ec2106ae39d9f node_modules/@auspicion/provident-storeroom-js-wasm/src/entry/kernel-attempt.mjs
// @source 59d5da8fbe552e4b80c517be4a3e7113c197770fef11e7c3e00f633e47923986 node_modules/@auspicion/provident-storeroom-js-wasm/src/entry/kernel-commit.mjs
// @source 0e9bf1740c0eaa180738eb68f112c5f5198d4bef6960d308207a716c3fcfa5aa node_modules/@auspicion/provident-storeroom-js-wasm/src/entry/kernel-foundations.mjs
// @source 73fdf559a059279e4adb7d0ca070395e7307a0344f8f64ea95b3cbac1085959f node_modules/@auspicion/provident-storeroom-js-wasm/src/entry/kernel-loader.mjs
// @source f77013ebe4f862e19bb972bbc8c964fdb5f146ac42fa97d9ff20d27710653543 node_modules/@auspicion/provident-storeroom-js-wasm/src/entry/kernel-registration.mjs
// @source 59895c147780a5d9a7925dc61c04049ebf8f7de258b3a9273e6df0c0378747e1 node_modules/@auspicion/provident-storeroom-js-wasm/src/entry/kernel-terminal.mjs
// @source e1170f22852c78b72ada308cf69292fb41f746dca306aff8429d1bfb7182f58d node_modules/@auspicion/provident-storeroom-js-wasm/src/entry/refusal.mjs
// @source db3f5fa36f940cd06c8a7ed72472e834a41f7fd0c76115e3e67ad3b95c4f89f4 node_modules/@auspicion/provident-storeroom-js-wasm/src/entry/state.mjs
// @source da6aee7fd52496ca42c1df0f254fb024f7b5a17537e0b232bcf5ec802f5fa9a4 node_modules/@auspicion/provident-storeroom-js-wasm/storeroom_js_binding.js
// @source 9d281915b8926995e50243e19c77fb91745869d7b4ab7f88f03cf12e92e507f3 node_modules/@auspicion/provident-storeroom-js-wasm/storeroom_js_binding_bg.wasm
// @source 75b6817e000498d6d9b5eb36d74def28d20202c5ce1af4ee155e2b99bfbe87fe node_modules/provident-ssr/dist/core/adapters.js
// @source e442b9a5e5df72e0608b67a5bffcc915a4fa5ac4dc85a857d5061eb0538b4b66 node_modules/provident-ssr/dist/core/bindings.js
// @source 4bd7c4c2528b8422835abd1ee4e3e51bab329691aac63d25e78933240d594f04 node_modules/provident-ssr/dist/core/body-runs.js
// @source d399540bae257c5a3775132148d06867e9169265bfbd2eec98aee6504c7fa1bb node_modules/provident-ssr/dist/core/client.js
// @source 62d7beea13cca903645ea2401e5e0e10a3f0156e4530ef294c228e8e5cff993e node_modules/provident-ssr/dist/core/compile-focus.js
// @source 576df50e0045ac9e62ae82a742696e6e2fd27c7a0a4595c5d85bd6c8f7e8ba5d node_modules/provident-ssr/dist/core/constants.js
// @source 569b4e100020edec7f18d77c6a15b57b49aeab12472a767ce06919a91549caf5 node_modules/provident-ssr/dist/core/debug.js
// @source d6102419e8741d7c6b3c060230a927d202b9a54e829c710ae029c836c393173a node_modules/provident-ssr/dist/core/derived.js
// @source 208bb66e902bd24040ff3b80dec1604d280047ae0f9446cfe006a0577221bde0 node_modules/provident-ssr/dist/core/errors.js
// @source da5227768bf8e479b665f7dae404cdfb5826d3ff79e73538d32bcca8036ea81c node_modules/provident-ssr/dist/core/events.js
// @source 1ffd59d7b4b8e6c23215eeaf63c1289e4081c70a982c46b6fb73a6c1990c46dc node_modules/provident-ssr/dist/core/handlers.js
// @source e0a6c30fe69fee14c2115c7d0bc5ded4135e85268c8d8e024449182ec752d417 node_modules/provident-ssr/dist/core/legacy-handlers.js
// @source cf7e141416597c4c623e5c975032167e4a9e08f5d8eddf4ce243aa630be99d3d node_modules/provident-ssr/dist/core/link.js
// @source 08e0c4434e0bc551931c806dd6bc6ec2eb956885eda5f155af1e993eef691df6 node_modules/provident-ssr/dist/core/node.js
// @source ccc54cba001bd7822742a776993fcb443f13912067bff7fd46b5b09637fd448f node_modules/provident-ssr/dist/core/ops.js
// @source 1460ed89d1e616eb83a6ce87d1088a2dd2dbee5d180ab591061893d9bfe2467c node_modules/provident-ssr/dist/core/payload.js
// @source 7fb41a98016e46c2390eee6c4cd81c5dc0749d478275820536720f6cd591a72b node_modules/provident-ssr/dist/core/registry.js
// @source ebdcec97c50ed865b1fcf8d4443295b9dd94592dbe617eceb3aaa7cb28d351ba node_modules/provident-ssr/dist/core/render-helpers.js
// @source e8de0718c7135710682eca323fa829b1e80f21143d088b3c844e349dbf17d5e1 node_modules/provident-ssr/dist/core/render.js
// @source 53f1bf3dd22998b6b8fc1f3f1ad1c96b9135db4399430e8280456de2ba69c3d1 node_modules/provident-ssr/dist/core/resolve.js
// @source 59eddb0e1dafd5c6f418c03f804d7aa5d59aef569ef39ee3e83b37587f590810 node_modules/provident-ssr/dist/core/serialize.js
// @source 480ca7d081af18ea7a7adfc2b061bcdc6b52b9fe077e7a39c28305af40ea6feb node_modules/provident-ssr/dist/core/state-cache.js
// @source 768fa8bc800fe3c1ceb7a48601cadada3dfd40869e8a647ab7456350648d6814 node_modules/provident-ssr/dist/core/style.js
// @source e30e436783e990dcb7d6db3d8390e0afe0e19848578af3652951639f1d9ba740 node_modules/provident-ssr/dist/core/supervisor.js
// @source 507e6339cba733ff5311ef72b7ea60361a13b8de048aefab623dbb0e979206f7 node_modules/provident-ssr/dist/core/translate.js
// @source bb13de7bf36aee1ce3774654851711d4890a1b696a06f4c92440c06d21b75189 node_modules/provident-ssr/dist/core/validation.js
// @source 51d0de26c97b41b0976c3c011c8c74b51b7e674107124e46b6d70560e408e57b node_modules/provident-ssr/dist/index.js
// @source 8789f7923ad95b83b17482ba56a1133e5e53dc07ee30d5dd9afc2345e6adb854 package.json
// @source 1063850e0da01be31b17ac4333deb79f928c592935e433a51f4af959cbf5b889 src/main/data/args.ts
// @source 06035289c9c2291a5b56ca8a421cc943a81682b32ee6bbc2a417294ba1270e8a src/main/data/journal.ts
// @source 9c86dc714256b21e8a1a58cad6d28996f2769c0b59a2e371208e8081cadb13cb src/main/data/mapper.ts
// @source 14aa557ea8d16e8046d27b3d78fc0c2b87cd97e501dba7a4d3dcd9e8fc9c3733 src/main/data/surface.ts
// @source 944a63f2b512c030d8a71cc74716bc48215d5a6f81db96e6a260b30ae6675f10 src/main/modules/activation.ts
// @source 9782b54de002877ad74318927f61fb8e084cf731f29eddd9a4e05e07b5f729ba src/main/modules/admission.ts
// @source f0cb013c61efe9b971378402baf04926a023e2abff19f7ae1814283d72477453 src/main/modules/handles.ts
// @source 29bfe2942d470cc0350ae4e783f7b8a0a9a2dfa956f7681b79cc01913e3b4051 src/main/modules/services.ts
// @source ed038e6df1488004d8d1b2bff85892ab404f9f6d1c18bd99e3bc62da6da63a57 src/main/tabs-record/index.ts
// @source 1345aa8c42e525b262560efcd45734188740d324fe8a8f7ec841f66ed12ea147 src/main/view-record/index.ts
// @source 44be57695b465674e1dfad4d488768a215f2b1ac595e91f998cd302ebcac5eaf src/main/view-surface/index.ts
// @source 4b8048edce2c96acd4e537aabb1633c6a5e6dbab78e9a3643dd72f8386a7e2a6 src/renderer/app-loading.ts
// @source 7fee3264c60ed7f1e3d3345dc36a411c1ac41ba0fa80b716a9edc4050e74edb1 src/renderer/auth-admin.ts
// @source da573079e50c59178dad22456c29d9b38bc9458a761876d33e5727b5e0bbbc8f src/renderer/auth-panels.ts
// @source 52fefe3d6caa00c786da4f4fe54bf1d297d6398e32cc18df8d9f1f55e8c417fe src/renderer/extensions.ts
// @source 66a114d81e5dd58315c772b580b0c963dcac98a8d2fbfc4d2131ee53d7e58ea5 src/renderer/module-channel-client.ts
// @source 13e7804315b3a45076e09ffd089fd080ec7fd5124514e04c42c06f8e1c7030fd src/renderer/module-client.ts
// @source 5a1b3e629ee0fac9752f9fc5a7615979293f7cb8d238ea85a6229f5bb740ee25 src/renderer/module-render.ts
// @source 052454a921e6cef65f1ed9f1f8f5cb9fbf4ffcb2f57fa62be810fb3380abb9d8 src/renderer/realm-data.ts
// @source 0a6aea4890bd9961e4c97a34f8bf3dbcef0eecf3c58e876940082afdd9e4ebb5 src/renderer/realm-tabs.ts
// @source 57f9a0d706ee4f0739155637f1d9348b617d1d86ee4f0a88caea89d6886db0e1 src/renderer/realm-view.ts
// @source b0e52a323e110ff31cb8e22afb66956d53ad079a0f2525d0dd7b6be008ac3fd5 src/renderer/render-descriptor.ts
// @source 5302b479d78bbbf779f2cfdebe456d11fa31ee7c78473325c723b207dbad19f0 src/renderer/render-pipeline.ts
// @source ddbbb9431a0df16deae098a987438bfdf372f8b8094bb752159eb1ef25c29842 src/renderer/renderer.ts
// @source 08bfb3430f51a88b2bf8011a55fffafe98823be26476d463cb666fe42e57f30d src/renderer/runtime.ts
// @source f4dfe48b48a6beb2db18e65235df341500d26c7aa8fc3ee81e91231da7630f19 src/renderer/secure-panels.ts
// @source ea77a8d62fca0b8a29a7728aec33888b9533f423b2111c64a85968d606190cdc src/renderer/security-client.ts
// @source ada7e6a1381a59c525fbededd07bc362f8734afc912c43e23f2e87ca4e65e1be src/renderer/space-loading.ts
// @source 724216011adec544e0b4cd2233ff94e775d9d266066154d1d36e833422f68309 src/renderer/tabs-client.ts
// @source bb0ee4c0be6a0b03b3e9dffb682822906edbcf04618475081c839b89f593f467 src/renderer/tabs-door.ts
// @source b51722564fb5a2c8833e63503162ff1eaba897ad50e0e8ee12c905c5f973ff68 src/renderer/view-client.ts
// @source 208e5fa3c44318bfb6270e4d6bc844ea1ee3962baba57f9972f72d7d1dbf5672 src/shared/app-branding.ts
// @source ce72632dbe77c4f0d3d58da33690acfa350f78327781b67fab62d5bd70c613a0 src/shared/app-namespace.ts
// @source 3b6cd6e4401e9722363dc13b271e3a15865a1d298b4727ffcd5a95773eb10425 src/shared/astral-contracts.ts
// @source 4879f56f58c30837513488639292aac7ce00a0f40f9af6059c6850e74de948b0 src/shared/auth-panel.ts
// @source 9945fcdafdff90abf32b0e88e2c4bce6b4ad6cc1babbce40ff45054941be4008 src/shared/broker-router.ts
// @source edd1c25f009fb348d9ee2311b899e2b119e9b51cad6232bb0ccc5fd30b1eaea3 src/shared/capability.ts
// @source b69de8ce259148f42e01a7a907f5d57deb68e75704660e237d8487fe6b6dac13 src/shared/commit-carrier.ts
// @source e5846b997d661abf8fbda7376cdf09d124b3a0fdf4e0ee99c8763ad76995baba src/shared/commit-log.ts
// @source c6ae4a52e8b55882ed4b1d69c303219b9ffb0835c8c0e34de48d44e28774f82b src/shared/demo-envelope.ts
// @source e9d02ba7800d5abb69c895179250f12fb2b52e51a2092c138b0228a2ff642ca8 src/shared/dialogue-door.ts
// @source db34e9bb81198c44fbc2bd14d399e9e5361923f17756c7ca7ab0391e123070f3 src/shared/family-door.ts
// @source 5b7830e578400652386405ccc2a56da623f5ad428f999eefdd4f0a4abde29754 src/shared/gesture-session.ts
// @source a334e345cc61c48ba095269a0e04cf81825e452b8f913afaf66a92b3c0c8a356 src/shared/gutter-affordance.ts
// @source 260559b259261d0a6826037788a74ed5b1180bac213c9ac459f8acbd0c7a6ab3 src/shared/gutter.ts
// @source b7c523a51143f308f45e880bd61c55343e7317e3fc1335aaef331085837627ef src/shared/key-door.ts
// @source 5b89eff83146539fea52566ebea862ace8edf92785fe97d99a2455f870ab0735 src/shared/module-broker.ts
// @source 0b25bbc71e9bb290f1ae666d324774694716142009eb5aaa6fb43d69e28de826 src/shared/module-contract.ts
// @source 40138fcc97cf13306712cc8ebf36a081302915b240ec87ff76cbafb83f898194 src/shared/overlay.ts
// @source debec9bf32b4938ad07c7d01b49027cdc8e81689484be420a1ada409165c6ab7 src/shared/placeholders.ts
// @source 7c744b50857a33596b6de62c01ced8f7d10b81c42a3f61b3864a4b1c52efad33 src/shared/refusal-printable.ts
// @source 704ab11b4ea047d124fe3720476b040cf474e83939c9de775754afddc4f947f7 src/shared/registry/index.ts
// @source a45d52cf5d0d83988e2d03fef0c62d4cd648fc369de3ece241fcf52e74b5d255 src/shared/render-event.ts
// @source c8bf6242949a0f53e5e6f5210c653eed6345bbf7c2bfac3503da6cee685be1c6 src/shared/service-capture.ts
// @source 11d38bd76294801f3b167ffc18c015ab82c4bed063ae69a094abaa74db76089b src/shared/settings-door.ts
// @source b15c2cff99d12084467d211adc9d88e5c5ef2397a0cc80e920d819fc7b1301f5 src/shared/storage-door.ts
// @source 2b90757c29ab7b847ed0193e470e3905a2eaf1fbda75a2e85934ac989482ef25 src/shared/store-defaults.ts
// @source ea248be6915fc76fa95686e6f20244ce3121c83f2b5e040937a1a0c50c00fb5c src/shared/store-realm.ts
// @source cfb9c0104becb06297f825d76594ba40dab675e6acc6bab035743e36377f9ed0 src/shared/store-scope.ts
// @source fa1dccffa352ec2d008b32ed39e550b35671d682a79369056fa59d136c58d9d0 src/shared/style-door.ts
// @source 14d8f138229afda6f8acd22d83f8d0d7befca7d364d7bf456ee07034e11305b0 src/shared/tabs-landing.ts
// @source 99fb9ca1fee7e52e61225cc649982ecc5fc8e9dc0cebe41fdd5bc477aae22e3c src/shared/theme.ts
// @source aba9806bfda63888660c9d503c69865ef7259f9a6ec1331f08f75db3f092228e src/shared/tile-nodes.ts
// @source 77880f5b81495729396851cbb34bfb6904e4115d26a17b88b08aac4b27b43288 src/shared/tile-tree.ts
// @source 9f891b15c111d05691598e712779623b41852e3198ee74898874795847f69fde src/shared/tiles.ts
// @source 6ceeb8a6d81f2d764c0654a78c935a691b040c25883d36cb55a8e9a7e50dff90 src/shared/title-bar.ts
// @source 7157679283fd1720854b6327dd328b55f455436cb63d64fcbf4b0c2b37b5d9fa src/shared/types.ts
// @source e10af52c3a7bd751fdd58a944127277da0af6c95c11b59cff01e0e5e42c4aea9 src/shared/view-shape.ts
// @end-sources
var __defProp = Object.defineProperty;
var __export = (target2, all) => {
  for (var name in all)
    __defProp(target2, name, { get: all[name], enumerable: true });
};

// src/shared/gesture-session.ts
var POINTER_TYPES = Object.freeze({
  start: "pointerdown",
  move: "pointermove",
  end: "pointerup",
  cancel: "pointercancel"
});
function readMember(holder, key) {
  try {
    if (holder === null || holder === void 0) return void 0;
    return holder[key];
  } catch {
    return void 0;
  }
}
function callableSource(candidate) {
  const onMember = readMember(candidate, "on");
  const offMember = readMember(candidate, "off");
  if (typeof onMember !== "function" || typeof offMember !== "function") return null;
  return candidate;
}
function resolveOptions(input) {
  const startHook = readMember(input, "onStart");
  const moveHook = readMember(input, "onMove");
  const endHook = readMember(input, "onEnd");
  const cancelHook = readMember(input, "onCancel");
  return {
    capture: Boolean(readMember(input, "capture")),
    onStart: typeof startHook === "function" ? startHook : void 0,
    onMove: typeof moveHook === "function" ? moveHook : void 0,
    onEnd: typeof endHook === "function" ? endHook : void 0,
    onCancel: typeof cancelHook === "function" ? cancelHook : void 0
  };
}
function createGestureSession(options) {
  const seam = callableSource(readMember(options, "source"));
  const commitMember = readMember(options, "commit");
  const commit2 = typeof commitMember === "function" ? commitMember : null;
  const entries = [];
  const counters = { calls: 0, gestures: 0, commits: 0, lastCode: "ok" };
  let slot = null;
  let ended = false;
  const refuseBegin = (code) => {
    counters.lastCode = code;
    return { ok: false, code };
  };
  const refuseTerminal = (code) => {
    counters.lastCode = code;
    return { ok: false, code, committed: false };
  };
  const callOn = (element, type, handler) => {
    if (seam === null) return false;
    try {
      seam.on(element, type, handler);
      counters.calls += 1;
      return true;
    } catch {
      return false;
    }
  };
  const callOff = (element, type, handler) => {
    if (seam === null) return false;
    try {
      seam.off(element, type, handler);
      counters.calls += 1;
      return true;
    } catch {
      return false;
    }
  };
  const connected = (element) => {
    const probe = readMember(seam, "isConnected");
    if (typeof probe !== "function") return true;
    try {
      const answer = probe.call(seam, element);
      counters.calls += 1;
      return answer !== false;
    } catch {
      return true;
    }
  };
  const capturePointer = (element) => {
    const member = readMember(seam, "capturePointer");
    if (typeof member !== "function") return;
    try {
      ;
      member.call(seam, element);
    } catch {
      return;
    }
  };
  const buildHandle = (record) => {
    const handle2 = {
      get id() {
        return record.id;
      },
      get element() {
        return record.element;
      },
      get active() {
        return record.active;
      },
      get outcome() {
        return record.outcome;
      },
      get value() {
        return record.value;
      },
      set(value) {
        if (record.active) record.value = value;
        return handle2;
      }
    };
    return handle2;
  };
  const attachedEntry = (element) => {
    for (const entry of entries) {
      if (entry.element === element && entry.attached) return entry;
    }
    return null;
  };
  const ledgerKnows = (element) => {
    for (const entry of entries) {
      if (entry.element === element) return true;
    }
    return false;
  };
  const detachTracking = (record) => {
    let removed = 0;
    if (callOff(record.element, POINTER_TYPES.move, record.tracking.move)) removed += 1;
    if (callOff(record.element, POINTER_TYPES.end, record.tracking.finish)) removed += 1;
    if (callOff(record.element, POINTER_TYPES.cancel, record.tracking.stop)) removed += 1;
    return removed;
  };
  const handleIsCurrent = (record, element, gesture) => {
    const id = readMember(gesture, "id");
    const owned = readMember(gesture, "element");
    return id === record.id && owned === element && element === record.element;
  };
  const runTerminal = (record, element, value, outcome) => {
    detachTracking(record);
    record.active = false;
    record.outcome = outcome;
    const final = outcome === "reset" ? value : value !== void 0 ? value : record.value;
    let hookError = null;
    try {
      const endHook = record.options.onEnd;
      if (endHook !== void 0) endHook(element, final);
    } catch (error) {
      hookError = error;
    }
    slot = null;
    let commitError = null;
    if (commit2 !== null) {
      counters.commits += 1;
      record.commits = 1;
      try {
        commit2(record.handle, final);
      } catch (error) {
        commitError = error;
      }
    }
    counters.lastCode = "ok";
    if (hookError !== null) throw hookError;
    if (commitError !== null) throw commitError;
  };
  const beginOperation = (element) => {
    if (ended) return refuseBegin("disposed");
    if (slot !== null) return refuseBegin("busy");
    const entry = attachedEntry(element);
    if (entry === null) return refuseBegin("not-installed");
    if (!connected(element)) return refuseBegin("disconnected");
    const record = {
      id: counters.gestures + 1,
      element,
      options: entry.options,
      handle: null,
      tracking: null,
      value: void 0,
      outcome: null,
      active: true,
      commits: 0
    };
    record.handle = buildHandle(record);
    record.tracking = {
      move: () => {
        if (!record.active) return;
        const moveHook = record.options.onMove;
        if (moveHook !== void 0) moveHook(record.handle);
      },
      finish: () => {
        endOperation(record.element, record.handle);
      },
      stop: () => {
        cancelOperation(record.element, record.handle);
      }
    };
    slot = record;
    const trackingAttached = [
      callOn(element, POINTER_TYPES.move, record.tracking.move),
      callOn(element, POINTER_TYPES.end, record.tracking.finish),
      callOn(element, POINTER_TYPES.cancel, record.tracking.stop)
    ];
    if (trackingAttached.some((ok) => !ok)) {
      detachTracking(record);
      record.active = false;
      slot = null;
      counters.lastCode = "not-installed";
      return { ok: false, code: "not-installed" };
    }
    if (record.options.capture) capturePointer(element);
    const startHook = record.options.onStart;
    if (startHook !== void 0) {
      try {
        startHook(element);
      } catch (error) {
        detachTracking(record);
        record.active = false;
        slot = null;
        throw error;
      }
    }
    if (ended || slot !== record) return refuseBegin("disposed");
    counters.gestures += 1;
    counters.lastCode = "ok";
    return { ok: true, gesture: record.handle };
  };
  const endOperation = (element, gesture, value) => {
    if (ended) return refuseTerminal("disposed");
    const record = slot;
    if (record === null || !record.active) return refuseTerminal("no-gesture");
    if (!handleIsCurrent(record, element, gesture)) return refuseTerminal("stale");
    runTerminal(record, element, value, "end");
    return { ok: true, code: "ok", committed: true };
  };
  const resetOperation = (element, gesture, value) => {
    if (ended) return refuseTerminal("disposed");
    const record = slot;
    if (record === null || !record.active) return refuseTerminal("no-gesture");
    if (!handleIsCurrent(record, element, gesture)) return refuseTerminal("stale");
    runTerminal(record, element, value, "reset");
    return { ok: true, code: "ok", committed: true };
  };
  const cancelOperation = (element, gesture) => {
    if (ended) return refuseTerminal("disposed");
    const record = slot;
    if (record === null || !record.active) return refuseTerminal("no-gesture");
    if (element !== record.element) return refuseTerminal("no-gesture");
    if (gesture !== void 0 && gesture !== null && !handleIsCurrent(record, element, gesture)) {
      return refuseTerminal("stale");
    }
    detachTracking(record);
    record.active = false;
    record.outcome = "cancel";
    slot = null;
    counters.lastCode = "ok";
    const cancelHook = record.options.onCancel;
    if (cancelHook !== void 0) cancelHook(element);
    return { ok: true, code: "ok", committed: false };
  };
  const installOperation = (element, options2) => {
    if (ended) return false;
    if (element === null || element === void 0) return false;
    if (ledgerKnows(element)) return false;
    if (seam === null) return false;
    const resolved = resolveOptions(options2);
    const handler = () => {
      beginOperation(element);
    };
    const attached = callOn(element, POINTER_TYPES.start, handler);
    if (!attached) return false;
    entries.push({ element, options: resolved, handler, attached: true });
    return true;
  };
  const disposeOperation = () => {
    if (ended) return { removed: 0, complete: true };
    ended = true;
    let removed = 0;
    let complete = true;
    const record = slot;
    if (record !== null && record.active) {
      const detached = detachTracking(record);
      removed += detached;
      if (detached !== 3) complete = false;
      record.active = false;
      record.outcome = "cancel";
      const cancelHook = record.options.onCancel;
      if (cancelHook !== void 0) {
        try {
          cancelHook(record.element);
        } catch {
          complete = complete;
        }
      }
    }
    slot = null;
    for (const entry of entries) {
      if (entry.attached && entry.handler !== null) {
        if (callOff(entry.element, POINTER_TYPES.start, entry.handler)) removed += 1;
        else complete = false;
      }
    }
    entries.length = 0;
    return { removed, complete };
  };
  const gestureReading = () => {
    const record = slot;
    if (record === null) return null;
    return {
      active: record.active,
      id: record.id,
      outcome: record.outcome,
      value: record.value,
      commits: record.commits
    };
  };
  const statsReading = () => {
    let installed = 0;
    for (const entry of entries) {
      if (entry.attached) installed += 1;
    }
    return {
      installed,
      sourceCalls: counters.calls,
      gestures: counters.gestures,
      commits: counters.commits,
      active: slot !== null && slot.active,
      gestureId: slot !== null && slot.active ? slot.id : 0,
      lastCode: counters.lastCode
    };
  };
  return {
    install: installOperation,
    begin: beginOperation,
    end: endOperation,
    reset: resetOperation,
    cancel: cancelOperation,
    dispose: disposeOperation,
    gesture: gestureReading,
    stats: statsReading,
    get disposed() {
      return ended;
    }
  };
}

// src/shared/gutter.ts
function clampToBounds(value, bounds) {
  const notANumber = Number.NaN;
  if (typeof value !== "number") return notANumber;
  const holder = bounds;
  let low;
  let high;
  try {
    low = holder === null || holder === void 0 ? void 0 : holder.min;
    high = holder === null || holder === void 0 ? void 0 : holder.max;
  } catch {
    return notANumber;
  }
  if (typeof low !== "number" || typeof high !== "number") return notANumber;
  return Math.max(low, Math.min(value, high));
}
function readMember2(host, key) {
  try {
    return host?.[key];
  } catch {
    return void 0;
  }
}
function callableMember(host, key) {
  const member = readMember2(host, key);
  return typeof member === "function" ? member : null;
}
function usableSession(candidate) {
  for (const key of ["install", "reset", "dispose", "stats", "gesture"]) {
    if (callableMember(candidate, key) === null) return false;
  }
  return true;
}
function createResizeController(options) {
  const session2 = readMember2(options, "session");
  const seamAxis = readMember2(options, "axisFor");
  const seamBounds = callableMember(options, "boundsFor");
  const seamDefault = callableMember(options, "defaultSizeFor");
  const seamResizable = callableMember(options, "isResizable");
  const seamSize = callableMember(options, "sizeFor");
  const commit2 = callableMember(options, "commit");
  const inert = !usableSession(session2);
  const entries = [];
  const counters = { attached: 0, gestures: 0, sinkCalls: 0, written: 0, resets: 0, lastCode: "ok" };
  let ended = false;
  const sessionEnded = () => readMember2(session2, "disposed") === true;
  const refusal = (code) => {
    counters.lastCode = code;
    return { ok: false, code, committed: false };
  };
  const tokenFor = (element) => {
    if (typeof seamAxis !== "function") return void 0;
    try {
      return seamAxis.call(options, element);
    } catch {
      return void 0;
    }
  };
  const decisionFor = (element, axis) => {
    if (seamResizable === null) return false;
    try {
      return seamResizable.call(options, element, axis) ? true : false;
    } catch {
      return false;
    }
  };
  const entryOf2 = (element) => {
    for (const entry of entries) {
      if (entry.element === element) return entry;
    }
    return null;
  };
  const liveEntryOf = (element) => {
    for (const entry of entries) {
      if (entry.element === element && entry.attached) return entry;
    }
    return null;
  };
  const attachedCount = () => {
    let live = 0;
    for (const entry of entries) {
      if (entry.attached) live += 1;
    }
    return live;
  };
  const pairFor = (element, axis) => {
    if (seamBounds === null) return void 0;
    return seamBounds.call(options, element, axis);
  };
  const write2 = (gesture, narrowed, reset2) => {
    if (typeof narrowed !== "number" || narrowed !== narrowed) {
      return;
    }
    if (commit2 === null) return;
    counters.sinkCalls += 1;
    try {
      if (reset2 === true) gesture.set(narrowed);
      commit2(gesture, narrowed);
      counters.written += 1;
    } catch {
      return;
    }
  };
  const buildEntry = (element, hooks) => {
    const entry = {
      element,
      hooks,
      attached: false,
      gesture: null,
      axis: void 0,
      resizable: false,
      narrowed: void 0,
      narrowedSet: false,
      spent: false,
      wrappedOnStart: (element0) => {
        entry.axis = tokenFor(element);
        entry.resizable = decisionFor(element, entry.axis);
        entry.gesture = null;
        entry.narrowed = void 0;
        entry.narrowedSet = false;
        entry.spent = false;
        counters.gestures += 1;
        const consumer = entry.hooks === null || entry.hooks === void 0 ? void 0 : entry.hooks.onStart;
        if (typeof consumer === "function") consumer(element0);
      },
      wrappedOnMove: (gesture) => {
        entry.gesture = gesture;
        entry.narrowed = void 0;
        entry.narrowedSet = false;
        entry.spent = false;
        const consumer = entry.hooks === null || entry.hooks === void 0 ? void 0 : entry.hooks.onMove;
        if (typeof consumer === "function") consumer(gesture);
      },
      wrappedOnEnd: (element0, value) => {
        const gesture = entry.gesture;
        const suppliedSet = entry.narrowedSet;
        entry.gesture = null;
        entry.narrowedSet = false;
        if (!suppliedSet) {
          entry.narrowed = void 0;
          if (entry.resizable && gesture !== null && seamSize !== null) {
            const size = seamSize.call(options, element, gesture, entry.axis);
            if (seamBounds === null) {
              entry.narrowed = clampToBounds(size, void 0);
            } else {
              const pair = seamBounds.call(options, element, entry.axis);
              entry.narrowed = pair === void 0 ? clampToBounds(size, void 0) : clampToBounds(size, pair);
            }
          }
        }
        try {
          const consumer = entry.hooks === null || entry.hooks === void 0 ? void 0 : entry.hooks.onEnd;
          if (typeof consumer === "function") {
            ;
            consumer(element0, value);
          }
        } finally {
          const narrowed = entry.narrowed;
          const spent = entry.spent;
          entry.gesture = null;
          entry.narrowed = void 0;
          entry.narrowedSet = false;
          if (gesture !== null && !spent) {
            entry.spent = true;
            write2(gesture, narrowed, suppliedSet);
          }
        }
      },
      wrappedOnCancel: (element0) => {
        const consumer = entry.hooks === null || entry.hooks === void 0 ? void 0 : entry.hooks.onCancel;
        if (typeof consumer === "function") consumer(element0);
      }
    };
    return entry;
  };
  const attach = (element, hooks) => {
    if (ended || inert || sessionEnded()) return false;
    if (element === null || element === void 0) return false;
    if (entryOf2(element) !== null) return false;
    const installer = callableMember(session2, "install");
    if (installer === null) return false;
    const entry = buildEntry(element, hooks === null || hooks === void 0 ? {} : hooks);
    const wrapped = {
      onStart: entry.wrappedOnStart,
      onMove: entry.wrappedOnMove,
      onEnd: entry.wrappedOnEnd,
      onCancel: entry.wrappedOnCancel
    };
    let installed = false;
    try {
      installed = Boolean(installer.call(session2, element, wrapped));
    } catch {
      installed = false;
    }
    if (!installed) return false;
    entry.attached = true;
    entries.push(entry);
    counters.attached = attachedCount();
    return true;
  };
  const detach = () => {
    if (ended || inert || sessionEnded()) return false;
    if (attachedCount() > 1) return false;
    const closer = callableMember(session2, "dispose");
    if (closer === null) return false;
    let report2;
    try {
      report2 = closer.call(session2);
    } catch {
      return false;
    }
    ended = true;
    for (const entry of entries) {
      entry.attached = false;
      entry.gesture = null;
      entry.narrowed = void 0;
      entry.narrowedSet = false;
      entry.spent = false;
    }
    counters.attached = 0;
    const record = report2;
    return record !== null && record !== void 0 && record.complete === true;
  };
  const reset = (element) => {
    if (inert) return { ok: false, code: "no-gesture", committed: false };
    const entry = liveEntryOf(element);
    if (entry === null || entry.gesture === null) return refusal("no-gesture");
    if (!entry.resizable) return refusal("not-resizable");
    const gesture = entry.gesture;
    let supplied;
    if (seamDefault !== null) {
      try {
        supplied = seamDefault.call(options, element, entry.axis);
      } catch {
        return refusal("unusable-default");
      }
    }
    if (!(typeof supplied === "number") || Number.isNaN(supplied)) {
      return refusal("unusable-default");
    }
    const pair = pairFor(element, entry.axis);
    const narrowed = clampToBounds(supplied, pair);
    const terminal2 = callableMember(session2, "reset");
    if (terminal2 === null) return refusal("no-gesture");
    const before = counters.written;
    entry.narrowed = narrowed;
    entry.narrowedSet = true;
    entry.spent = false;
    let answer;
    try {
      answer = terminal2.call(session2, element, gesture, narrowed);
    } catch {
      entry.narrowed = void 0;
      entry.narrowedSet = false;
      entry.spent = false;
      return refusal("no-gesture");
    }
    entry.narrowed = void 0;
    entry.narrowedSet = false;
    entry.spent = false;
    entry.gesture = null;
    counters.resets += 1;
    const record = answer;
    const code = record !== null && record !== void 0 && typeof record.code === "string" ? record.code : "ok";
    counters.lastCode = code;
    const wrote = counters.written > before;
    return { ok: wrote, code, committed: wrote };
  };
  const stats = () => {
    return {
      attached: counters.attached,
      gestures: counters.gestures,
      sinkCalls: counters.sinkCalls,
      written: counters.written,
      resets: counters.resets,
      lastCode: counters.lastCode
    };
  };
  return {
    attach,
    detach,
    reset,
    stats,
    get detached() {
      return ended || sessionEnded();
    }
  };
}

// src/shared/gutter-affordance.ts
function resolveEventPointer(event) {
  if (event === null || event === void 0) return null;
  const holder = event;
  let x;
  let y;
  try {
    x = holder["clientX"];
    y = holder["clientY"];
  } catch {
    return null;
  }
  return pointerPair(x, y);
}
function resolvePointerPosition(value) {
  if (value === null || value === void 0) return null;
  if (typeof value !== "object" && typeof value !== "function") return null;
  const holder = value;
  let x;
  let y;
  try {
    x = holder["x"];
    y = holder["y"];
  } catch {
    return null;
  }
  return pointerPair(x, y);
}
function pointerPair(x, y) {
  if (typeof x !== "number" || typeof y !== "number") return null;
  if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
  return Object.freeze({ x, y });
}
function cursorDeclarationFor(value) {
  if (value === null || value === void 0) return void 0;
  if (typeof value !== "object" && typeof value !== "function") return void 0;
  let declaration;
  try {
    if (!Object.hasOwn(value, "cursor")) return void 0;
    declaration = value["cursor"];
  } catch {
    return void 0;
  }
  if (typeof declaration !== "string") return void 0;
  const trimmed = declaration.trim();
  return trimmed.length === 0 ? void 0 : trimmed;
}
function domEventSource() {
  return {
    on(element, type, handler) {
      if (element === null || element === void 0 || typeof element !== "object") return;
      let attach;
      try {
        attach = element["addEventListener"];
      } catch {
        return;
      }
      if (typeof attach !== "function") return;
      try {
        attach.call(element, type, handler);
      } catch {
        return;
      }
    },
    off(element, type, handler) {
      if (element === null || element === void 0 || typeof element !== "object") return;
      let detach;
      try {
        detach = element["removeEventListener"];
      } catch {
        return;
      }
      if (typeof detach !== "function") return;
      try {
        detach.call(element, type, handler);
      } catch {
        return;
      }
    },
    isConnected(element) {
      if (element === null || element === void 0 || typeof element !== "object") return false;
      let present;
      try {
        present = element["isConnected"];
      } catch {
        return false;
      }
      return present === true;
    }
  };
}
function seamAnswer(seam, args) {
  if (typeof seam !== "function") return { answered: false, value: void 0 };
  try {
    return { answered: true, value: seam(...args) };
  } catch {
    return { answered: false, value: void 0 };
  }
}
function preDragReading(start, pair) {
  const clamped = clampToBounds(start, pair);
  return Number.isFinite(clamped) ? clamped : start;
}
function revertStateFor(value, token, resizable) {
  if (typeof value !== "number" || !Number.isFinite(value)) return null;
  return { value, token, valid: false, resizable };
}
function createGutterAffordance(options) {
  const read = (key) => {
    try {
      return options?.[key];
    } catch {
      return void 0;
    }
  };
  const session2 = read("session");
  const source2 = read("source");
  const element = read("element");
  const sizeFromPointer = read("sizeFromPointer");
  const pointerOf = read("pointerOf");
  const moveTypeOf = read("moveTypeOf");
  const axisOf = read("axisOf");
  const cursorOf = read("cursorOf");
  const applyPreview2 = read("applyPreview");
  const applyCursor = read("applyCursor");
  const startSizeOf = read("startSizeOf");
  const boundsOf = read("boundsOf");
  const resizableOf = read("resizableOf");
  const commit2 = read("commit");
  const isDragValid = read("isDragValid");
  const counters = { moves: 0, previews: 0, cursorWrites: 0, cursorClears: 0, resets: 0, drops: 0, lastCursor: "" };
  let record = null;
  let hovered = false;
  let attached = false;
  let detached = false;
  let recoverable = false;
  const listeners = [];
  const revertFor = (current, pair) => current.started ? revertStateFor(preDragReading(current.start, pair), current.token, current.resizable) : null;
  const writePreview = (state) => {
    if (!Number.isFinite(state.value)) return;
    if (typeof applyPreview2 !== "function") return;
    counters.previews += 1;
    applyPreview2(state);
  };
  const resetArm = (current) => {
    const answer = resetEntry === null ? null : resetEntry(element);
    const accepted = answer !== null && answer !== void 0 && answer.ok === true;
    if (accepted) counters.resets += 1;
    const revert = current.revert;
    record = null;
    if (revert !== null) writePreview(revert);
  };
  const dropArm = (current) => {
    counters.drops += 1;
    const revert = current.preRevert;
    record = null;
    if (revert !== null) {
      try {
        writePreview(revert);
      } finally {
        record = null;
      }
    }
  };
  const onMoveTurn = (event) => {
    counters.moves += 1;
    const current = record;
    if (current === null) return;
    current.moved = true;
    if (!current.started) {
      current.start = seamAnswer(startSizeOf, [element, current.token]).value;
      current.started = true;
    }
    const resolvePointer = () => typeof pointerOf === "function" ? resolvePointerPosition(seamAnswer(pointerOf, [event]).value) : resolveEventPointer(event);
    const pointer = resolvePointer();
    const pairs = seamAnswer(boundsOf, [element, current.token]);
    const pair = pairs.answered ? pairs.value : void 0;
    const sizes = seamAnswer(sizeFromPointer, [pointer, current.start]);
    const raw = sizes.answered ? sizes.value : void 0;
    const value = clampToBounds(raw, pair);
    const state = { value, token: current.token, valid: true, resizable: current.resizable };
    const veto = typeof isDragValid === "function" ? isDragValid(state) : void 0;
    const pointerResolved = pointer !== null;
    const valid = pointerResolved && Number.isFinite(value) && veto !== false;
    current.value = null;
    current.preRevert = revertFor(current, pair);
    current.revert = revertFor(current, pair);
    if (!valid) {
      resetArm(current);
      return;
    }
    current.valid = true;
    current.value = value;
    if (!current.resizable) return;
    try {
      writePreview({ value, token: current.token, valid, resizable: current.resizable });
    } catch (thrown) {
      record = null;
      throw thrown;
    }
  };
  const onMoveHook = (gesture) => {
    const current = record;
    if (current === null) return;
    if (current.value === null) return;
    gesture.set(current.value);
  };
  const onStartHook = () => {
    const current = record;
    if (current === null) return;
    current.establish = true;
    const preDragSize = seamAnswer(startSizeOf, [element, current.token]);
    current.start = preDragSize.value;
    current.started = true;
    const pairs = seamAnswer(boundsOf, [element, current.token]);
    const pair = pairs.answered ? pairs.value : void 0;
    current.pair = pair;
    current.paired = true;
    current.preRevert = revertFor(current, pair);
    current.revert = current.preRevert;
  };
  const onTerminal = () => {
    record = null;
  };
  const onCancelHook = () => {
    const current = record;
    if (current === null) return;
    const revert = current.preRevert;
    try {
      if (revert !== null) writePreview(revert);
    } finally {
      record = null;
    }
  };
  const onHoverEnter = () => {
    hovered = true;
    const token = seamAnswer(axisOf, [element]);
    const mapped = seamAnswer(cursorOf, [token.value]);
    const declaration = cursorDeclarationFor(mapped.answered ? mapped.value : void 0);
    if (declaration === void 0) return;
    counters.cursorWrites += 1;
    counters.lastCursor = declaration;
    if (typeof applyCursor === "function") applyCursor(element, declaration);
  };
  const onHoverExit = () => {
    if (!hovered) return;
    hovered = false;
    counters.cursorClears += 1;
    if (typeof applyCursor === "function") applyCursor(element, void 0);
  };
  const onPointerDownTurn = (event) => {
    let button;
    try {
      button = event?.["button"];
    } catch {
      button = void 0;
    }
    if (typeof button !== "number" || button !== 2) return;
    const current = record;
    if (current === null) return;
    if (!current.moved) return;
    dropArm(current);
  };
  const tokenFor = (el) => {
    const token = seamAnswer(axisOf, [el]).value;
    record = {
      token,
      start: void 0,
      started: false,
      establish: true,
      resizable: false,
      value: null,
      pair: void 0,
      paired: false,
      valid: false,
      moved: false,
      preRevert: null,
      revert: null
    };
    return token;
  };
  const decisionFor = (el) => {
    const decision = seamAnswer(resizableOf, [el, record === null ? void 0 : record.token]);
    const resizable = decision.answered ? decision.value === true : false;
    if (record !== null) record.resizable = resizable;
    return resizable;
  };
  const controller = createResizeController({
    session: session2,
    axisFor: (el) => tokenFor(el),
    boundsFor: (el, token) => {
      const answer = seamAnswer(boundsOf, [el, token]);
      return answer.answered ? answer.value : void 0;
    },
    /** **THE GESTURE'S ALREADY-TAKEN PRE-DRAG READING IS REUSED HERE** (`§2.4` item 3:
     *  *"`startSizeOf(element, token)` is called EXACTLY ONCE per gesture, in `onStart`"*; `§5.5.1`
     *  `P-GU-IM-2`: *"`startSizeOf` — EXACTLY ONCE per gesture, at establishment"*). The composed
     *  controller reads this seam at a RESET terminal, and the as-filed closure consulted the
     *  caller's seam THERE — a second read on the invalid path (**MEASURED over a full invalid
     *  path: `1` read at establishment, `1` after a valid move, `2` after the INVALID move**). The
     *  record already holds that establishment answer, and the two readings cannot disagree
     *  (`§2.4` item 3's closing clause), so the record's own value IS what the reset clamps. The
     *  one fallback below serves only a gesture that never took an establishment reading at all
     *  (there is then nothing to reuse); it reuses nothing and hides nothing. */
    defaultSizeFor: (el, token) => {
      if (record !== null && record.started) return record.start;
      const answer = seamAnswer(startSizeOf, [el, token]);
      return answer.answered ? answer.value : void 0;
    },
    isResizable: (el, token) => {
      const decision = seamAnswer(resizableOf, [el, token]);
      const resizable = decision.answered ? decision.value === true : false;
      if (record !== null) record.resizable = resizable;
      return decision.answered ? decision.value : void 0;
    },
    sizeFor: (_el, gesture) => gesture.value,
    commit: commit2
  });
  const resetEntry = (() => {
    const member = controller["reset"];
    return typeof member === "function" ? member.bind(controller) : null;
  })();
  const registerListener = (type, handler) => {
    if (type.length === 0) return false;
    const take = source2 === null || source2 === void 0 ? void 0 : source2["on"];
    if (typeof take !== "function") return false;
    try {
      ;
      source2.on(element, type, handler);
    } catch {
      return false;
    }
    listeners.push({ type, handler });
    return true;
  };
  const removeOwnListeners = () => {
    const give = source2 === null || source2 === void 0 ? void 0 : source2["off"];
    for (const listener of listeners) {
      if (typeof give !== "function") break;
      try {
        ;
        source2.off(element, listener.type, listener.handler);
      } catch {
        continue;
      }
    }
    listeners.length = 0;
  };
  const attach = () => {
    if (attached || detached) return false;
    if (element === null || element === void 0 || typeof element !== "object") return false;
    const hoverEnterRegistered = registerListener("pointerover", onHoverEnter);
    const hoverExitRegistered = registerListener("pointerout", onHoverExit);
    const pointerDownRegistered = registerListener("pointerdown", onPointerDownTurn);
    if (!hoverEnterRegistered || !hoverExitRegistered || !pointerDownRegistered) {
      removeOwnListeners();
      recoverable = true;
      return false;
    }
    const controllerAttached = controller.attach(element, {
      onStart: onStartHook,
      onMove: onMoveHook,
      onEnd: onTerminal,
      onCancel: onCancelHook
    });
    if (!controllerAttached) {
      removeOwnListeners();
      return false;
    }
    const moveType = seamAnswer(moveTypeOf, [element]);
    const token = moveType.answered ? moveType.value : void 0;
    if (typeof token === "string" && token.length > 0) {
      if (!registerListener(token, onMoveTurn)) {
        removeOwnListeners();
        recoverable = true;
        return false;
      }
    }
    attached = true;
    recoverable = false;
    return true;
  };
  const detach = () => {
    if (!attached && !recoverable || detached) return false;
    removeOwnListeners();
    const reported = controller.detach();
    detached = true;
    recoverable = false;
    return reported === true;
  };
  const stats = () => ({
    moves: counters.moves,
    previews: counters.previews,
    cursorWrites: counters.cursorWrites,
    cursorClears: counters.cursorClears,
    resets: counters.resets,
    drops: counters.drops,
    lastCursor: counters.lastCursor
  });
  return {
    attach,
    detach,
    get detached() {
      return detached || controller.detached === true;
    },
    stats,
    controller
  };
}

// src/shared/view-shape.ts
var PANE_STATUS_WORDS = ["busy", "waiting", "done"];
var DEFAULT_PANE_ID = "pane-a";
var DEFAULT_PANE_SIZE = 100;
var DEFAULT_PANE_BOUNDS = { min: 0, max: 200 };
var DECLARED_PANE_IDS = [];
var DECLARED_ZONE_IDS = ["top", "bottom", "left", "right"];
var MENUS_PANE_ZONE_ID = "top";
var DEFAULT_ZONE_SIZES = [
  { id: "top", size: 140 },
  // a HEIGHT: the bar under the title bar, where the menus pane stands
  { id: "bottom", size: 60 },
  // a HEIGHT: the strip at the foot of the window
  { id: "left", size: 120 },
  // a WIDTH: the rail at the stage's left
  { id: "right", size: 90 }
  // a WIDTH: the rail at the stage's right
];
var viewZonesPlaceholder = (ids, sizeOf) => {
  const family = {};
  for (const id of ids) family[id] = defaultZoneRecord(id, sizeOf);
  return family;
};
var defaultZoneRecord = (id, sizeOf) => {
  const held = DEFAULT_ZONE_SIZES.find((entry) => entry.id === id);
  if (held !== void 0) return { size: held.size };
  const declared = sizeOf?.(id);
  return typeof declared === "number" && Number.isFinite(declared) ? { size: declared } : {};
};
var viewPanesPlaceholder = (ids, zoneOf2, sizeOf, orderOf) => {
  const family = {};
  for (const id of ids) {
    const geometry = defaultPaneGeometry(id);
    const declared = sizeOf?.(id);
    const width = typeof declared?.width === "number" && Number.isFinite(declared.width) && declared.width >= 0 ? declared.width : geometry.width;
    const height = typeof declared?.height === "number" && Number.isFinite(declared.height) && declared.height >= 0 ? declared.height : geometry.height;
    const record = { width, height };
    const order = orderOf?.(id);
    if (typeof order === "number" && Number.isInteger(order) && order >= 0) record["index"] = order;
    if (id === DEFAULT_PANE_ID) {
      record["bounds"] = { min: DEFAULT_PANE_BOUNDS.min, max: DEFAULT_PANE_BOUNDS.max };
    } else {
      record["zone"] = zoneOf2?.(id) ?? MENUS_PANE_ZONE_ID;
    }
    family[id] = record;
  }
  return family;
};
var defaultPaneGeometry = (id) => ({
  id,
  width: DEFAULT_PANE_SIZE,
  height: DEFAULT_PANE_SIZE,
  bounds: { min: DEFAULT_PANE_BOUNDS.min, max: DEFAULT_PANE_BOUNDS.max }
});
var paneGeometryIn = (panes, id) => {
  const held = panes.find((pane2) => pane2.id === id);
  if (held === void 0) {
    return { status: "committed", pane: defaultPaneGeometry(id), source: "default" };
  }
  const pane = { id: held.id, width: held.width, height: held.height };
  if (held.bounds !== void 0) pane.bounds = { min: held.bounds.min, max: held.bounds.max };
  if (held.zone !== void 0) pane.zone = held.zone;
  if (held.index !== void 0) pane.index = held.index;
  if (held.collapsed !== void 0) pane.collapsed = held.collapsed;
  if (held.status !== void 0) pane.status = held.status;
  if (held.updatedAt !== void 0) pane.updatedAt = held.updatedAt;
  return { status: "committed", pane, source: "record" };
};
var zoneIn = (zones, id) => {
  const held = zones.find((zone2) => zone2.id === id);
  if (held === void 0) return null;
  const zone = { id: held.id };
  if (held.slot !== void 0) zone.slot = held.slot;
  if (held.distance !== void 0) zone.distance = held.distance;
  if (held.size !== void 0) zone.size = held.size;
  if (held.display !== void 0) zone.display = held.display;
  if (held.collapsed !== void 0) zone.collapsed = held.collapsed;
  return zone;
};

// src/shared/tile-tree.ts
var zoneSize = (id) => DEFAULT_ZONE_SIZES.find((entry) => entry.id === id)?.size;
var CHROME = 14;
var chromeLane = (id, overlay = false) => ({ id, kind: "chrome", size: CHROME, ...overlay ? { overlay: true } : {} });
var WINDOW_TREE = {
  id: "window",
  kind: "layout",
  axis: "vertical",
  children: [
    { id: "top", kind: "zone", size: zoneSize("top") },
    chromeLane("top-collapse", true),
    chromeLane("zone-top-horizontal"),
    {
      id: "arrangement",
      kind: "layout",
      axis: "horizontal",
      minSize: 240,
      children: [
        { id: "left", kind: "zone", size: zoneSize("left") },
        chromeLane("left-collapse", true),
        chromeLane("zone-left-vertical"),
        { id: "stage", kind: "stage", minSize: 320 },
        chromeLane("zone-right-vertical"),
        { id: "right", kind: "zone", size: zoneSize("right") },
        chromeLane("right-collapse", true)
      ]
    },
    chromeLane("zone-bottom-horizontal"),
    { id: "bottom", kind: "zone", size: zoneSize("bottom") },
    chromeLane("bottom-collapse", true)
  ]
};

// src/shared/demo-envelope.ts
var ZONE_TOP_STRIP_ID = "zone-top-horizontal";
var ZONE_BOTTOM_STRIP_ID = "zone-bottom-horizontal";
var ZONE_LEFT_STRIP_ID = "zone-left-vertical";
var ZONE_RIGHT_STRIP_ID = "zone-right-vertical";
var GUTTER_CURSORS = {
  "gutter-vertical": "col-resize",
  "gutter-horizontal": "row-resize",
  "menus-vertical": "col-resize",
  [ZONE_TOP_STRIP_ID]: "row-resize",
  [ZONE_BOTTOM_STRIP_ID]: "row-resize",
  [ZONE_LEFT_STRIP_ID]: "col-resize",
  [ZONE_RIGHT_STRIP_ID]: "col-resize"
};
var GUTTER_AFFORDANCE_ID = "gutter-horizontal";
var TABS_ROWS_ID = "tab-rows";
function gutterSeamExample() {
  const attributeOf = (element, key) => {
    if (element === null || element === void 0 || typeof element !== "object") return null;
    try {
      const read = element["getAttribute"];
      if (typeof read === "function") {
        const carried = read.call(element, key);
        if (typeof carried === "string" && carried.length > 0) return carried;
      }
    } catch {
    }
    const holder = element;
    const raw = holder?.dataset?.[key];
    return typeof raw === "string" && raw.length > 0 ? raw : null;
  };
  const axisOf = (element) => {
    const authored = attributeOf(element, "axis");
    return authored !== null ? authored : GUTTER_AFFORDANCE_ID;
  };
  const paneOf2 = (element) => element?.parentElement;
  return {
    /** THE SIZE the drag asks for: the pointer's own coordinate minus the pre-drag size, which
     *  is the mapping the demo's authored pane declares. `start` is whatever the gesture's own
     *  pre-drag read answered, so the `typeof` gate mirrors the family's one coordinate rule. */
    sizeFromPointer: (pointer, start) => typeof pointer?.x === "number" ? pointer.x - start : Number.NaN,
    axisOf,
    /** THE CURSOR the axis token maps to — a VALUE in this DATA file, never in the module. */
    cursorOf: (token) => ({ cursor: GUTTER_CURSORS[String(token)] }),
    /** THE CURSOR: the handle's own declaration is written through its style member. */
    applyCursor: (element, declaration) => {
      const holder = element;
      if (holder === null || holder === void 0 || holder.style === null || holder.style === void 0) return;
      holder.style["cursor"] = declaration === void 0 ? "" : declaration;
    },
    /** THE RESIZABILITY: the authored pane declares it (`props.resizable` → the bare
     *  `resizable` attribute); an ABSENT attribute is the demo's own "no veto" reading. */
    resizableOf: (element) => attributeOf(paneOf2(element), "resizable") !== "false",
    /** **THE POINTER RESOLVER — THE EXAMPLE'S OWN READS OF THE FORWARDED EVENT** (`§2.1`'s
     *  `pointerOf` cell, `§2.4` item 1/2, `§3.1 M-12): the wiring's source forwards the DOM event
     *  as the handler's first argument, so the example obtains the pair from it through the SAME
     *  `typeof` + `Number.isFinite` gate the affordance's own resolver uses. Returning `null` here
     *  (the as-filed form) made every live move INVALID by rule (`§2.3` item 5 clause (i), the
     *  reset arm) and the authored card could drive nothing — L-4/ADV-GU-7. A non-object, an
     *  absent or non-number member and a throwing accessor all answer `null`, so a caller's
     *  miswiring is still the DECLARED degradation and never a throw. */
    pointerOf: (event) => {
      if (event === null || event === void 0 || typeof event !== "object") return null;
      let x;
      let y;
      try {
        const holder = event;
        x = holder["clientX"];
        y = holder["clientY"];
      } catch {
        return null;
      }
      if (typeof x !== "number" || typeof y !== "number") return null;
      if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
      return Object.freeze({ x, y });
    }
  };
}
var TABS_ROW_HOOKS_KIND = { [TABS_ROWS_ID]: "placement" };

// src/shared/types.ts
var FOUNDATION_GROUPS = [
  { id: "read", label: "read (get_rendered_html, get_markdown, list_targets, get_node_state, code.get, code.validate)" },
  { id: "dispatch", label: "dispatch (synthetic event driving)" },
  { id: "graph", label: "graph (load, op, export, validate, teardown)" },
  { id: "code", label: "code (code.set/create/delete/load \u2014 evaluates handler bodies)" },
  { id: "module", label: "module (module.install/update/list + module:<name>.<tool> extensions \u2014 trusted-equivalent to code)" },
  { id: "data", label: "data (data.read/write/delete/list/journal/rollback \u2014 the central store, and undo)" }
];
var TOOL_GROUP_IDS = FOUNDATION_GROUPS.map((group) => group.id);
var MENUS_SLOT = {
  file: "menu-file",
  edit: "menu-edit",
  view: "menu-view",
  window: "menu-window"
};
var MENUS_SLOT_IDS = Object.values(MENUS_SLOT);

// src/shared/key-door.ts
var FOUNDATION_KEYS = [
  { chord: "Ctrl+0", role: "resetzoom" },
  { chord: "Ctrl+=", role: "zoomin" },
  { chord: "Ctrl+-", role: "zoomout" },
  { chord: "F11", role: "togglefullscreen" }
];
var RESERVED_CHORDS = /* @__PURE__ */ new Set([
  ...FOUNDATION_KEYS.map((entry) => entry.chord),
  "Ctrl+Q",
  "Ctrl+W",
  "Ctrl+R",
  "Ctrl+Shift+R",
  "Ctrl+Shift+I",
  "Ctrl+M",
  "Alt+F4",
  "Ctrl+Z",
  "Ctrl+Y",
  "Ctrl+X",
  "Ctrl+C",
  "Ctrl+V",
  "Ctrl+A"
]);

// node_modules/@auspicion/provident-storeroom-js-wasm/src/constraint-kernel.mjs
var constraint_kernel_exports = {};
__export(constraint_kernel_exports, {
  commit: () => commit,
  log: () => log,
  register: () => register,
  remove: () => remove,
  report: () => report,
  runAttempt: () => runAttempt
});

// node_modules/@auspicion/provident-storeroom-js-wasm/src/entry/kernel-foundations.mjs
var KC = {
  address: "KC-1",
  // ConstraintAddressRefused
  arg: "KC-2",
  // ConstraintArgRefused
  violated: "KC-3",
  // ConstraintViolated
  repairFailed: "KC-4",
  // ConstraintRepairFailed
  repairRepeat: "KC-5",
  // ConstraintRepairRepeat
  repeat: "KC-6",
  // ConstraintRepeat
  attemptOpen: "KC-7",
  // ConstraintAttemptOpen
  rollbackFloor: "KC-8",
  // ConstraintRollbackFloor
  saveFailed: "KC-9"
  // ConstraintSaveFailed
};
var KC_TOKENS = Object.values(KC);
var STORE_FLOOR_CODES = ["RollbackCompacted", "JournalOpUnknown"];
var SETTLED_ON_THE_PASSING_ARM = /* @__PURE__ */ Symbol.for("provident-storeroom.settled-on-the-passing-arm");
var SAVE_FAILED_AT_THE_TERMINAL_ARM = /* @__PURE__ */ Symbol.for("provident-storeroom.save-failed-at-the-terminal-arm");
var KERNEL_REFUSAL = /* @__PURE__ */ Symbol.for("provident-storeroom.kernel-refusal");
var TERMINAL_ARM = /* @__PURE__ */ Symbol.for("provident-storeroom.terminal-arm");
function refuse(status, message, log2, address) {
  throw {
    status,
    message,
    log: log2 === void 0 ? [] : log2,
    address: kernelRefusalAddress(address),
    [KERNEL_REFUSAL]: true
  };
}
function kernelRefusalAddress(address) {
  if (Array.isArray(address) === false) return null;
  const segments = [];
  for (let i = 0; i < address.length; i += 1) appendOwn(segments, address[i]);
  return segments;
}
var CONSTRAINT_BODY_THREW = /* @__PURE__ */ Symbol.for("provident-storeroom.constraint-body-threw");
function markBodyThrow(thrown, address, log2) {
  const carried = /* @__PURE__ */ Object.create(null);
  carried.address = address.map((segment) => String(segment)).join("/");
  carried.segments = kernelRefusalAddress(address);
  carried.log = Array.isArray(log2) ? log2 : [];
  const isObject = thrown !== null && (typeof thrown === "object" || typeof thrown === "function");
  if (isObject === false) return { value: thrown, [CONSTRAINT_BODY_THREW]: carried };
  try {
    Object.defineProperty(thrown, CONSTRAINT_BODY_THREW, {
      value: carried,
      writable: true,
      enumerable: false,
      configurable: true
    });
    return thrown;
  } catch {
    return { value: thrown, [CONSTRAINT_BODY_THREW]: carried };
  }
}
var MESSAGE_CEILING = 307;
function clipText(text, limit) {
  if (typeof text !== "string") return "";
  if (limit <= 0) return "";
  if (text.length <= limit) return text;
  let kept = "";
  for (let i = 0; i < limit; i += 1) kept += text[i];
  return kept;
}
function bordered(text, limit) {
  const budget = limit - 1;
  if (text.length <= limit) return text;
  if (budget <= 0) return "\u2026";
  return `${clipText(text, budget)}\u2026`;
}
function throwableForm(thrown, room) {
  const limit = room === void 0 ? MESSAGE_CEILING : typeof room === "number" && room > 1 ? room : 1;
  if (thrown === null) return bordered("`null`", limit);
  const kind = typeof thrown;
  if (kind === "undefined") return bordered("no value at all (the body threw `void 0`)", limit);
  if (kind === "string") return bordered(`a string whose text is ${quoted(thrown, limit)}`, limit);
  if (kind === "number") return bordered(`a number whose value is ${String(thrown)}`, limit);
  if (kind === "boolean") return bordered(`a boolean whose value is ${String(thrown)}`, limit);
  if (kind === "bigint") return bordered(`a bigint whose value is ${String(thrown)}`, limit);
  if (kind === "symbol") return bordered("a symbol, which carries no text a log can print", limit);
  if (kind === "function") return bordered("a function, which carries no message", limit);
  let message;
  let name;
  let log2;
  let status;
  try {
    message = ownMember(thrown, "message");
    name = ownMember(thrown, "name");
    status = ownMember(thrown, "status");
    log2 = ownMember(thrown, "log");
  } catch {
    return bordered("an object this frame could not read, so its form is not printed", limit);
  }
  if (typeof status === "string" && status.length > 0 && typeof message === "string" && message.length > 0 && Array.isArray(log2) === true) {
    const count = log2.length;
    const counted = count === 1 ? "1 log entry" : `${count} log entries`;
    let first = null;
    if (count > 0) {
      const head = log2[0];
      if (head !== null && typeof head === "object") {
        const said = ownMember(head, "message");
        if (typeof said === "string") first = said;
      }
    }
    const quotedFirst = first === null ? "" : ` \u2014 its first message is ${quoted(first, limit)}`;
    return bordered(`a refusal, ${quoted(status, limit)}, carrying ${count === 0 ? "no log entry" : counted}${quotedFirst}`, limit);
  }
  const named = typeof name === "string" && name.length > 0 ? ` named ${quoted(name, limit)}` : "";
  if (typeof message === "string") {
    return bordered(`an object${named} whose own \`message\` member is the string ${quoted(message, limit)}`, limit);
  }
  return bordered(`an object${named} carrying no own string \`message\` member`, limit);
}
function boundedEntryMessage(head, detail, tail) {
  const before = typeof head === "string" ? head : "";
  const middle = typeof detail === "string" ? detail : "";
  const after = typeof tail === "string" ? tail : "";
  return bordered(`${before}${middle}${after}`, MESSAGE_CEILING);
}
function quoted(text, limit) {
  const room = limit - 2;
  const kept = clipText(text, room > 1 ? room : 1);
  try {
    const spelled = JSON.stringify(kept);
    return typeof spelled === "string" ? spelled : "a value this frame could not quote";
  } catch {
    return "a value this frame could not quote";
  }
}
function boundedQuotation(text, limit) {
  return quoted(text, limit === void 0 ? MESSAGE_CEILING : limit);
}
function isKernelRefusal(value) {
  return value !== null && typeof value === "object" && value[KERNEL_REFUSAL] === true;
}
function inDomainAddress(address) {
  if (!Array.isArray(address)) return false;
  for (let i = 0; i < address.length; i += 1) {
    const segment = address[i];
    if (typeof segment === "string") continue;
    if (typeof segment === "number" && Number.isInteger(segment) && segment >= 0) continue;
    return false;
  }
  return true;
}
function inDomainId(id) {
  return typeof id === "string" && id.length > 0;
}
function pairSpelling(pair, address) {
  return `${addressSpelling(address === void 0 ? pair.addresses[0] : address)}#${pair.id}`;
}
function addressSpelling(address) {
  let spelled = "";
  for (let position = 0; position < address.length; position += 1) {
    spelled += position === 0 ? `${String(address[position])}` : `/${String(address[position])}`;
  }
  return spelled;
}
function pairRowAt(kernel, address, id) {
  for (const [key, pair] of kernel.pairs) {
    if (pair.id !== id) continue;
    if (pair.addresses.some((standing) => sameAddress(standing, address))) return { key, pair };
  }
  return null;
}
function sameAddress(left, right) {
  if (!Array.isArray(left) || !Array.isArray(right)) return false;
  if (left.length !== right.length) return false;
  for (let i = 0; i < left.length; i += 1) {
    const a = left[i];
    const b = right[i];
    if (typeof a !== typeof b) return false;
    if (a !== b) return false;
  }
  return true;
}
var KERNEL_SLOT = /* @__PURE__ */ Symbol.for("provident-storeroom.kernel");
function sealClosedReport(kernel, ref, report2) {
  if (ref === null || typeof ref !== "object") return;
  kernel.closed.set(ref, report2);
  if (typeof ref.id !== "string") return;
  try {
    kernel.closedIds.set(ref.id, new WeakRef(ref));
    pruneClosedIds(kernel);
  } catch {
  }
}
var CLOSED_ID_SWEEP = 256;
function pruneClosedIds(kernel) {
  kernel.closedSeals += 1;
  if (kernel.closedSeals % CLOSED_ID_SWEEP !== 0) return;
  const kept = /* @__PURE__ */ new Map();
  for (const [id, ref] of kernel.closedIds) {
    if (ref.deref() !== void 0) kept.set(id, ref);
  }
  kernel.closedIds = kept;
}
function kernelFor(store) {
  let kernel = store[KERNEL_SLOT];
  if (kernel === void 0) {
    kernel = {
      // **THE REGISTRATION REGISTRY, KEYED BY THE PAIR — `(address, id)` — AND UNIQUE OVER THAT TUPLE**
      // (`contract.md §5.1`'s `S-KEY`; `kernel-surface.md §2.1` item 1, `CC-7`), in first-registration order.
      // **ONE ROW PER PAIR, CARRYING EVERY ADDRESS IT STANDS AT** — `{ addresses, id, constraint }` — so *"one
      // pair, N registry rows, removal clears all N"* is one row here and N at the store (`contract.md §2.6`
      // item 4). **THE KEY IS A STRUCTURAL `[address, id]` TUPLE AND NOT A SPELLED STRING** (`pairKey` above):
      // no separator exists to collide, `addressToken` is not reintroduced, and a pair at a different address
      // is a DIFFERENT row however the two pairs would spell.
      pairs: /* @__PURE__ */ new Map(),
      // **⟶ `byAddress` IS DELETED** (`P: docs/pending.md · R-B3`, the operative ruling, verbatim: *"Delete
      // byAddress — attempt.address already carries it"*; `contract.md §2.8` item 2 item (1)): `evaluate` and
      // `registrationRerun` READ THE PAIR LIST OFF `attempt.address`, which is IN HAND ONE FRAME ABOVE the
      // only two `byAddress.get` calls. **THEY SO READING `kernel.pairs` BY ADDRESS IS A SCAN, NOT AN INDEX.**
      //
      // **⟶ AND `kernel.homes` IS DELETED WHOLE, with its `has` guard in ONE ACT** (`P: docs/pending.md ·
      // D-v`, verbatim: *"`kernel.homes` … DELETED. It is written once and READ NOWHERE in the file — dead
      // state"*; `contract.md §2.8` item 3): **the guard and the map's declaration leave together, so no
      // intermediate tree holds a guarded write to a deleted map** (`kernel-selection.md §2` item 5).
      //
      // pair id -> THE STORE'S OWN HANDLE the pair's registration answered. The kernel "mints no token for a
      // store-minted handle" (`§2.2` item 1) and "THE ONE THING THE KERNEL DOES WITH THE HANDLE IS RECORD IT"
      // (`§2.2` item 3) — so the handle the delivery is keyed by is recorded here and nowhere else.
      // **THIS IS NOT RETIRED** (`P: docs/pending.md · R-B3`, item (ii), verbatim: *"it is what the
      // `pending`/check-off machinery keys on, and P-7's pair shape lands in that same list"*).
      handles: /* @__PURE__ */ new Map(),
      // **⟶ `kernel.held` IS DELETED WITH `addressToken`'s site (v)**: the `KC-7` membership test is now a
      // STRUCTURAL comparison against the live attempts' addresses (`P: docs/pending.md · M-3`, items (iii)
      // and (v)), and **THE REFUSAL ITSELF IS UNMOVED** — a second `K-2` at a HELD address is refused
      // (`contract.md §2.8` item 7; `S-20`).
      //
      // **AND THE INSTANCE IS RECORDED BESIDE THE STATE SO A KERNEL-SIDE ACT CAN REACH THE APP'S OWN PUBLISHED
      // MEMBERS WITHOUT A SECOND POSITION BEING THREADED THROUGH** (`contract.md §2.9` item 2: `K-6` calls
      // `removeListener`, and this is how the kernel holds the instance it acts on).
      // **THE INSTANCE'S OWN ATTEMPT STATE — THE LIVE RECORDS, THE CLOSED RECORDS AND THE COUNTER THE ATTEMPT
      // `id` IS MINTED FROM** (`D-30`'s clause above). **`live` IS ALSO WHAT `KC-7`'s HOLD READS**: an attempt
      // is placed here the instant the store's write verb returns and is removed by its own terminal act
      // (`release`), so THIS map's membership IS the hold and no second structure is taken
      // (`attempt-lifecycle.md §2.4` item 8 (ii) (g); `contract.md §2.8` item 7).
      live: /* @__PURE__ */ new Map(),
      // **⟶ A `WeakMap` KEYED BY THE ATTEMPT'S REF OBJECT — `D-175`.**
      // **⟶ A `WeakMap` KEYED BY THE ATTEMPT'S REF — `D-175` — WITH A WEAK ID INDEX BESIDE IT, so `§2.15`'s two forms both answer.
      closed: /* @__PURE__ */ new WeakMap(),
      closedIds: /* @__PURE__ */ new Map(),
      closedSeals: 0,
      attempts: 0,
      // **⟶ AND THE COMMIT'S FRAME, 2026-10-28 (`D-53`)**: the stack of attempts whose commit the kernel is, at
      // this instant, invoking caller code inside. `K-2` reads its top and joins that attempt's list; a write
      // reached with no frame standing OPENS a commit and starts its own list. It is the instance's own, exactly
      // as `live`/`closed` are (`D-30`), so no two stores share a frame and no module-level stack exists.
      frames: [],
      store
    };
    Object.defineProperty(store, KERNEL_SLOT, {
      value: kernel,
      enumerable: false,
      writable: false,
      configurable: false
    });
  }
  return kernel;
}
var EXTERNAL_CALL = /* @__PURE__ */ Symbol.for("provident-storeroom.external-call");
function externalCall(store, run) {
  const channel = store !== null && typeof store === "object" ? store[EXTERNAL_CALL] : void 0;
  if (typeof channel === "function") return channel(run);
  return run();
}
function appendOwn(list, value) {
  Object.defineProperty(list, list.length, {
    value,
    writable: true,
    enumerable: true,
    configurable: true
  });
  return list;
}
function ownMember(value, name) {
  const descriptor = Object.getOwnPropertyDescriptor(value, name);
  if (descriptor === void 0 || !Object.hasOwn(descriptor, "value")) return void 0;
  return descriptor.value;
}
var COMMIT_LOG = /* @__PURE__ */ Symbol.for("provident-storeroom.commit-log");
var COMMIT_LOG_SHARED = /* @__PURE__ */ Symbol.for("provident-storeroom.commit-log-shared");
function sealHandoff(report2, shared) {
  if (report2 === null || typeof report2 !== "object") return report2;
  const log2 = report2.log;
  if (shared !== true && Array.isArray(log2) === true) Object.freeze(log2);
  if (Object.isExtensible(report2) === true) {
    Object.defineProperty(report2, COMMIT_LOG_SHARED, {
      value: shared === true,
      writable: false,
      enumerable: false,
      configurable: true
    });
  }
  Object.freeze(report2);
  return report2;
}
function enterCommitFrame(kernel, log2) {
  appendOwn(kernel.frames, { log: log2 });
}
function leaveCommitFrame(kernel) {
  const kept = [];
  for (let i = 0; i + 1 < kernel.frames.length; i += 1) appendOwn(kept, kernel.frames[i]);
  kernel.frames = kept;
}
function commitLogInFlight(kernel) {
  return kernel.frames.length === 0 ? null : kernel.frames[kernel.frames.length - 1].log;
}
function append(attempt, kind, iteration, message, state) {
  const held = iteration !== null && typeof iteration === "object" ? iteration : null;
  const pair = held === null ? void 0 : ownMember(held, "pair");
  const op = held === null ? void 0 : ownMember(held, "op");
  const id = pair === void 0 || pair === null || typeof pair.id !== "string" ? null : pair.id;
  const opId = op === void 0 || op === null || typeof op.opId !== "string" ? null : op.opId;
  appendOwn(attempt.log, {
    kind,
    id,
    opId,
    message,
    state: state === void 0 ? null : state
  });
}
function withdraw(attempt, entry) {
  const at = attempt.log.indexOf(entry);
  if (at === -1) return;
  attempt.log.splice(at, 1);
}
function landedOp(attempt, returned, invokedFor) {
  const candidate = ownMember(returned, "op");
  if (candidate === void 0) return null;
  if (candidate === null || typeof candidate !== "object") return null;
  const candidateOpId = ownMember(candidate, "opId");
  if (typeof candidateOpId !== "string" || candidateOpId.length === 0) return null;
  for (const held of attempt.ops) {
    if (held !== null && typeof held === "object" && held.opId === candidateOpId) return null;
  }
  const floor = invokedFor !== null && invokedFor !== void 0 && typeof invokedFor.seq === "number" ? invokedFor.seq : null;
  const candidateSeq = ownMember(candidate, "seq");
  if (floor !== null && (typeof candidateSeq !== "number" || candidateSeq <= floor)) return null;
  return candidate;
}
var PAIR_APPLICABLE = "applicable";
var PAIR_SKIPPED_ABSENT = "absent";
function pairApplication(store, address) {
  const parent = address.slice(0, address.length - 1);
  try {
    store.readLiteral(parent);
  } catch (refused) {
    const status = refused !== null && typeof refused === "object" ? ownMember(refused, "status") : void 0;
    return status === "ReadTargetIsBranch" ? PAIR_APPLICABLE : PAIR_SKIPPED_ABSENT;
  }
  return PAIR_APPLICABLE;
}
function pairAppliesAt(store, pair) {
  const addresses = pair !== null && typeof pair === "object" ? pair.addresses : void 0;
  if (!Array.isArray(addresses)) return false;
  for (let i = 0; i < addresses.length; i += 1) {
    if (pairApplication(store, addresses[i]) === PAIR_APPLICABLE) return true;
  }
  return false;
}
function pairsTriggered(kernel, triggered, joined) {
  const out = [];
  if (!Array.isArray(triggered)) return out;
  for (const [key, pair] of kernel.pairs) {
    if (triggeredNames(triggered, pair.id) || triggeredNames(joined, pair.id)) appendOwn(out, key);
  }
  return out;
}
function triggeredNames(triggered, id) {
  if (!Array.isArray(triggered)) return false;
  for (let i = 0; i < triggered.length; i += 1) {
    const element = triggered[i];
    if (element === null || typeof element !== "object") continue;
    if (ownMember(element, "handle") === id) return true;
  }
  return false;
}
function attemptHeldAt(kernel, address) {
  for (const attempt of kernel.live.values()) {
    if (sameAddress(attempt.address, address)) return true;
  }
  return false;
}

// node_modules/@auspicion/provident-storeroom-js-wasm/src/entry/kernel-terminal.mjs
function attemptIdOf(reference) {
  if (typeof reference === "string") return reference;
  if (reference !== null && typeof reference === "object" && typeof reference.id === "string") {
    return reference.id;
  }
  return null;
}
function commitAttemptIdOf(commitRecord) {
  if (commitRecord !== null && typeof commitRecord === "object" && commitRecord.attempt !== null && typeof commitRecord.attempt === "object" && typeof commitRecord.attempt.id === "string") {
    return commitRecord.attempt.id;
  }
  return attemptIdOf(commitRecord);
}
function terminal(kernel, attempt, status, message) {
  const floor = composeRollback(kernel, attempt, attempt.ops);
  const floorGoverns = floor !== null && status !== KC.saveFailed;
  const finalStatus = floorGoverns ? KC.rollbackFloor : status;
  const finalMessage = floorGoverns ? `the per-op rollback met the store's own ${floor.code} at ${floor.opId}` : floor === null ? message : `${message} \u2014 the per-op rollback then met the store's own ${floor.code} at ${floor.opId}`;
  append(attempt, "outcome", { pair: null, op: attempt.ops[attempt.ops.length - 1] }, finalMessage, finalStatus);
  if (attempt.record !== void 0) {
    const returnedSet = attempt.write.triggered.map((element) => element.handle);
    const repairSet = Array.isArray(attempt.repairTriggered) ? attempt.repairTriggered : [];
    attempt.record.pending = attempt.record.pending.filter((entry) => !returnedSet.includes(entry.handle) && !repairSet.includes(entry.handle));
  }
  attempt.status = "closed";
  attempt.throwState = finalStatus;
  attempt.throwMessage = finalMessage;
  attempt.report = {
    attempt: attempt.ref,
    // THE `outcome` MEMBER IS THE ATTEMPT'S OWN TWO-ARM ANSWER — `'passed'` or `'failed'` — and NEVER
    // the arm's `KC` token, which belongs to the thrown form's `status` and to the `outcome` ENTRY's
    // `state` (`PAR-C-5`'s observable: "its terminal record placed with `outcome: 'failed'`"; the two
    // members read the same token string only in `status`/`state`, `fail-surface.md §1.1` item 1 (c)).
    outcome: "failed",
    ops: attempt.ops.slice(),
    log: attempt.log,
    rollback: attempt.rollback.slice()
  };
  sealClosedReport(kernel, attempt.ref, attempt.report);
  release(kernel, attempt);
}
function release(kernel, attempt) {
  kernel.live.delete(attempt.ref.id);
}
function close(kernel, attempt, outcome) {
  attempt.status = "closed";
  const report2 = {
    attempt: attempt.ref,
    outcome,
    ops: attempt.ops.slice(),
    log: attempt.log,
    rollback: []
  };
  attempt.report = report2;
  sealClosedReport(kernel, attempt.ref, report2);
  release(kernel, attempt);
  return report2;
}
function composeRollback(kernel, attempt, ops) {
  if (ops.length === 0) return null;
  const first = ops[0];
  if (attempt.checkpoint !== null && first.opId === attempt.checkpoint) return null;
  const plan = floorCallPlan(attempt, ops);
  let floor = null;
  for (let index = 0; index < plan.length; index += 1) {
    const call = plan[index];
    let answer = "ok";
    let failed = false;
    let record = null;
    try {
      record = attempt.store.rollback(call.opId);
    } catch (thrown) {
      failed = true;
      answer = thrown !== null && typeof thrown === "object" && typeof thrown.status === "string" ? thrown.status : "the call threw";
    }
    if (floor === null && failed && STORE_FLOOR_CODES.includes(answer)) {
      floor = { opId: call.opId, code: answer };
    }
    const undoneOps = record !== null && Array.isArray(record.undoneOps) ? record.undoneOps : [];
    appendOwn(attempt.rollback, {
      opId: call.opId,
      answer,
      failed,
      undoneOps,
      // THE THROWING ARM CANNOT READ A RETURNED `RollbackResult`: the state stands at the NAMED OP's own
      // subtree, read at the store's own verb (item 3) — the subtree of THIS call's address.
      restoredTo: record !== null && record.restoredTo !== void 0 && record.restoredTo !== null ? record.restoredTo : baseState(attempt.store, call.address),
      checkpoint: attempt.checkpoint
    });
  }
  return floor;
}
function floorCallPlan(attempt, ops) {
  const candidates = [];
  for (let index = 0; index < ops.length; index += 1) {
    const op = ops[index];
    let known = false;
    for (let seen = 0; seen < candidates.length; seen += 1) {
      if (sameSegments(candidates[seen].address, op.address)) {
        known = true;
        break;
      }
    }
    if (known === false) appendOwn(candidates, { address: op.address, order: index });
  }
  for (let index = 1; index < candidates.length; index += 1) {
    const held = candidates[index];
    let at = index - 1;
    while (at >= 0 && (candidates[at].address.length > held.address.length || candidates[at].address.length === held.address.length && candidates[at].order > held.order)) {
      candidates[at + 1] = candidates[at];
      at -= 1;
    }
    candidates[at + 1] = held;
  }
  const issued = [];
  const plan = [];
  for (let index = 0; index < candidates.length; index += 1) {
    const candidate = candidates[index];
    let covered = false;
    let unreachable = false;
    for (let seen = 0; seen < issued.length; seen += 1) {
      const one = issued[seen];
      if (addressBelow(one.address, candidate.address) === false) continue;
      if (one.floor <= candidate.order) {
        covered = true;
        break;
      }
      for (let scan = one.floor; scan < ops.length; scan += 1) {
        if (addressBelow(candidate.address, ops[scan].address)) {
          unreachable = true;
          break;
        }
      }
      if (unreachable) break;
    }
    if (covered || unreachable) continue;
    const floorOp = ops[candidate.order];
    appendOwn(issued, { address: candidate.address, floor: candidate.order });
    appendOwn(plan, { address: candidate.address, opId: floorOp.opId });
  }
  return plan;
}
function addressBelow(outer, inner) {
  if (outer.length > inner.length) return false;
  for (let index = 0; index < outer.length; index += 1) {
    if (!sameSegment(outer[index], inner[index])) return false;
  }
  return true;
}
function sameSegment(left, right) {
  return typeof left === typeof right && left === right;
}
function sameSegments(left, right) {
  if (left.length !== right.length) return false;
  for (let index = 0; index < left.length; index += 1) {
    if (!sameSegment(left[index], right[index])) return false;
  }
  return true;
}
function baseState(store, address) {
  try {
    return { present: true, value: store.read(address) };
  } catch (refused) {
    return { present: false, value: void 0 };
  }
}
function log(store, reference) {
  const kernel = kernelFor(store);
  const id = attemptIdOf(reference);
  const live = kernel.live.get(id);
  if (live !== void 0) {
    refuse(KC.attemptOpen, `the constraint attempt ${id} is still open`, []);
  }
  const key = reference !== null && typeof reference === "object" ? reference : kernel.closedIds.get(id)?.deref();
  const closed = key === void 0 ? void 0 : kernel.closed.get(key);
  if (closed !== void 0) return Array.isArray(closed.log) ? closed.log : [];
  refuse(KC.arg, `no constraint attempt answers to ${id}`, []);
}
function dropHandoff(kernel, report2) {
  if (report2 === null || typeof report2 !== "object") return;
  const attempt = report2.attempt;
  if (attempt === null || typeof attempt !== "object" || typeof attempt.id !== "string") return;
  sealClosedReport(kernel, attempt, {
    attempt,
    outcome: report2.outcome,
    ops: report2.ops,
    rollback: report2.rollback
  });
}
function report(store, reference) {
  const kernel = kernelFor(store);
  const id = attemptIdOf(reference);
  const live = kernel.live.get(id);
  if (live !== void 0) {
    refuse(KC.attemptOpen, `the constraint attempt ${id} is still open`, []);
  }
  const key = reference !== null && typeof reference === "object" ? reference : kernel.closedIds.get(id)?.deref();
  const closed = key === void 0 ? void 0 : kernel.closed.get(key);
  if (closed !== void 0) return closed;
  refuse(KC.arg, `no constraint attempt answers to ${id}`, []);
}

// node_modules/@auspicion/provident-storeroom-js-wasm/src/entry/kernel-registration.mjs
var EXTERNAL_CALL2 = /* @__PURE__ */ Symbol.for("provident-storeroom.external-call");
var REGISTER_BODY = /* @__PURE__ */ Symbol.for("provident-storeroom.register-body");
var LISTEN_ROUTE = /* @__PURE__ */ Symbol.for("provident-storeroom.listen-route");
var REGISTRATION_SAVE = /* @__PURE__ */ Symbol.for("provident-storeroom.registration-save");
var REGISTRATION_DELIVER = /* @__PURE__ */ Symbol.for("provident-storeroom.registration-deliver");
var REPAIR_LEG = /* @__PURE__ */ Symbol.for("provident-storeroom.repair-leg");
function repairInCommit(store, commit2, run, invocation) {
  const channel = store !== null && typeof store === "object" ? store[EXTERNAL_CALL2] : void 0;
  if (typeof channel === "function") {
    invocation.bracketed = true;
    return channel(run, commit2);
  }
  return run();
}
function repairLegs(store, kernel, invocation, attemptsBefore) {
  if (invocation.bracketed !== true) return [];
  if (kernel.attempts !== attemptsBefore) return [];
  const channel = store !== null && typeof store === "object" ? store[REPAIR_LEG] : void 0;
  if (typeof channel !== "function") return [];
  try {
    const legs = Reflect.apply(channel, store, []);
    return Array.isArray(legs) ? legs : [];
  } catch (unanswered) {
    return [];
  }
}
function constraintInCommit(store, commit2, run) {
  const channel = store !== null && typeof store === "object" ? store[EXTERNAL_CALL2] : void 0;
  if (typeof channel === "function") return channel(run, commit2);
  return run();
}
function register(store, address, id, constraint) {
  const kernel = kernelFor(store);
  if (!inDomainAddress(address)) {
    refuse(
      KC.address,
      "the registration address is outside the store's own address domain: an address is an array of string keys or non-negative integer indices, the empty array included",
      []
    );
  }
  if (!inDomainId(id) || typeof constraint !== "function") {
    refuse(
      KC.arg,
      "a registration's key is an address and a NON-EMPTY STRING id, and its third argument is a function",
      [],
      address
    );
  }
  const key = id;
  const standing = kernel.pairs.get(key);
  const set = standing === void 0 ? [address.slice()] : standing.addresses.some((held) => sameAddress(held, address)) ? standing.addresses : [...standing.addresses, address.slice()];
  const adopted = store[LISTEN_ROUTE](id, set);
  const install = store[REGISTER_BODY];
  if (typeof install === "function") install.call(store, id, constraint, "constraint");
  if (standing === void 0) {
    kernel.pairs.set(key, { addresses: set, id, constraint });
    kernel.handles.set(key, adopted);
  } else {
    standing.constraint = constraint;
    standing.addresses = set;
    kernel.handles.set(key, adopted);
  }
  let refused;
  try {
    refused = registrationEvaluation(kernel, store, address, id, constraint);
  } catch (thrown) {
    withdrawRegistration(kernel, address, id, standing === void 0, adopted);
    throw thrown;
  }
  if (refused !== null) {
    withdrawRegistration(kernel, address, id, standing === void 0, adopted);
    throw refused;
  }
  return adopted;
}
function withdrawRegistration(kernel, address, id, fresh, home) {
  if (!fresh) return;
  const key = id;
  kernel.pairs.delete(key);
  kernel.handles.delete(key);
  try {
    remove(kernel.store, { address: [address], id });
  } catch {
  }
  return home;
}
function registrationEvaluation(kernel, store, address, id, constraint) {
  if (pairApplication(store, address) !== PAIR_APPLICABLE) return null;
  const commitRecord = { attempt: null, op: null, triggered: [], pending: [] };
  const commitLog2 = [];
  let outcome;
  const context = registrationContext(store, address, null);
  enterCommitFrame(kernel, commitLog2);
  try {
    outcome = constraintInCommit(store, commitRecord, () => constraint(context));
  } catch (body) {
    throw markBodyThrow(body, address, commitLog2);
  } finally {
    leaveCommitFrame(kernel);
  }
  if (outcome === true) return null;
  const outcomeRepair = outcome !== null && typeof outcome === "object" && Object.hasOwn(outcome, "message") ? ownMember(outcome, "repair") : void 0;
  const repair = typeof outcomeRepair === "function" ? outcomeRepair : null;
  if (repair === null) return registrationRefusal(address, id, commitLog2);
  return registrationAttempt(kernel, store, { address, id, repair, log: commitLog2, commit: commitRecord });
}
function registrationContext(store, address, attemptRef) {
  return {
    address: address.slice(),
    // `tier` — ABSENT, and `op` — ABSENT: the two members carrying the landing's own absence, spelled
    // `null` on that clause's (2) and (5).
    tier: null,
    // `value` — READ, not landed, and `undefined` at an address holding nothing (that clause's (3) (e)).
    value: readCurrent(store, address),
    attempt: attemptRef,
    op: null
  };
}
function readCurrent(store, address) {
  try {
    return store.read(address);
  } catch (refused) {
    return void 0;
  }
}
function registrationRepairContext(store, address, id, commitRecord, landed, purged, owed) {
  return {
    address: address.slice(),
    id,
    // `tier` — ABSENT, spelled `null`; `value` — READ, not landed; `op` — ABSENT, spelled `null`.
    tier: null,
    value: readCurrent(store, address),
    op: null,
    // THE COMMIT THE REPAIR IS PART OF — a FRESH LIST, never the record's own member (`§2.3` item 2).
    pending: Array.isArray(commitRecord.pending) ? commitRecord.pending.slice() : [],
    // THE SEVENTH MEMBER, AT THIS INSTANT ALONE (`PIN-6` (ii)): the route the repair may take — and it is
    // handed THE FRAME'S OWN LIST of the ops it lands (`D-106` arm 1), which no record carries — **and the
    // SECOND frame local beside it, the one `PIN-17` (iv) declares** (`purged`, below). **⟶ AND THE THIRD FRAME
    // LOCAL BESIDE THEM FROM 2026-11-06 — `owed`: THE WATCHED SETS THE ROUTE'S LANDINGS ANSWER, taken at the act
    // for the DELIVER seat `D-125` item `1` opens.** It is the route's own datum and no record's.
    write: registrationRoute(store, commitRecord, landed, purged, owed)
  };
}
function registrationRoute(store, commitRecord, landed, purged, owed) {
  return function write2(address, tier, value) {
    if (arguments.length > 3) {
      throw new TypeError(
        "the registration write route takes three positions \u2014 (address, tier, value) \u2014 and no fourth: the commit is the registration's own and cannot be named"
      );
    }
    const answered = store.write(address, tier, value, commitRecord);
    if (answered !== null && typeof answered === "object" && answered.op !== null && answered.op !== void 0) {
      appendOwn(landed, answered.op);
      const carried = value !== null && typeof value === "object";
      const below = answered.op.tier !== "file";
      if (carried === true && below === true && Array.isArray(purged)) {
        appendOwn(purged, answered.op.opId);
      }
      const fired = ownMember(answered, "triggered");
      if (Array.isArray(fired) && fired.length > 0 && Array.isArray(owed)) {
        appendOwn(owed, { triggered: fired, address: answered.op.address });
      }
    }
    return answered;
  };
}
function registrationAttempt(kernel, store, pair) {
  const address = pair.address;
  const row = pairRowAt(kernel, address, pair.id);
  const key = row === null ? pair.id : row.key;
  kernel.attempts += 1;
  const attempt = {
    ref: { id: `attempt-${kernel.attempts}` },
    store,
    address: address.slice(),
    tier: null,
    value: void 0,
    // `commit` — THE REGISTRATION ACT'S OWN `CommitRecord` (`3-bis` (a)): this kernel's four members, with
    // no write's op and no write's triggered set, because a registration lands no `K-2` of its own. **⟶ IT IS THE
    // RECORD THE EVALUATION ALREADY BUILT AND NAMED (`D-53`), not a second one**, so the commit the constraint
    // body was asked inside and the commit its repair joins are ONE.
    commit: pair.commit,
    write: null,
    ops: [],
    // **AND THE LIST IS THAT COMMIT'S OWN, BY REFERENCE** (`D-53`).
    log: pair.log,
    ran: [],
    appliedRepairs: [],
    rollback: [],
    checkpoint: null,
    checkedOff: [],
    status: "open",
    report: null
  };
  append(attempt, "constraint-check", { pair, op: null }, `the evaluation of ${pair.id}`);
  appendOwn(attempt.ran, key);
  append(attempt, "repair-run", { pair, op: null }, "the pair's repair was attempted at registration");
  const landed = [];
  const purged = [];
  const owed = [];
  const repairInvocation = { bracketed: false };
  const attemptsBefore = kernel.attempts;
  let result;
  const repairContext = registrationRepairContext(store, address, pair.id, attempt.commit, landed, purged, owed);
  try {
    enterCommitFrame(kernel, attempt.log);
    result = repairInCommit(store, attempt.commit, () => pair.repair(repairContext), repairInvocation);
  } catch (body) {
    closeRegistrationAttempt(kernel, attempt, landed, "failed", null, owed);
    return registrationRefusal(address, pair.id, attempt.log);
  } finally {
    leaveCommitFrame(kernel);
  }
  const repaired = repairLegs(store, kernel, repairInvocation, attemptsBefore);
  for (let leg = 0; leg < repaired.length; leg += 1) {
    const one = repaired[leg];
    if (one === null || typeof one !== "object") continue;
    const legOp = ownMember(one, "op");
    if (legOp === null || typeof legOp !== "object") continue;
    const elements = ownMember(one, "triggered");
    if (!Array.isArray(elements) || elements.length === 0) continue;
    appendOwn(owed, { triggered: elements, address: ownMember(legOp, "address") });
  }
  const ok = result !== null && typeof result === "object" && ownMember(result, "ok") === true;
  const produced = ok ? landedOp(attempt, result, null) : null;
  if (produced === null) {
    closeRegistrationAttempt(kernel, attempt, landed, "failed", null, owed);
    return registrationRefusal(address, pair.id, attempt.log);
  }
  appendOwn(attempt.ops, produced);
  appendOwn(attempt.appliedRepairs, key);
  const entry = attempt.log[attempt.log.length - 1];
  entry.opId = produced.opId;
  entry.message = `the repair ${pair.id} landed ${produced.opId}`;
  let failed;
  try {
    failed = registrationRerun(kernel, attempt, produced, key);
  } catch (body) {
    closeRegistrationAttempt(kernel, attempt, landed, "failed", null, owed);
    throw body;
  }
  if (failed !== null) {
    closeRegistrationAttempt(kernel, attempt, landed, "failed", null, owed);
    if (failed === CYCLE_ARM) return cycleRefusal(address, pair.id, attempt.log);
    return registrationRefusal(address, pair.id, attempt.log);
  }
  closeRegistrationAttempt(kernel, attempt, landed, "passed", purged, owed);
  return null;
}
var CYCLE_ARM = "CYCLE";
function repairOffered(outcome) {
  if (outcome === null || typeof outcome !== "object") return false;
  return typeof ownMember(outcome, "repair") === "function";
}
function cycleRefusal(address, id, log2) {
  return {
    status: "ConstraintPassRefused",
    segment: address.map((segment) => String(segment)).join("/"),
    container: "constraints",
    id,
    log: Array.isArray(log2) ? log2 : [],
    [KERNEL_REFUSAL]: true
  };
}
function registrationRerun(kernel, attempt, produced, key) {
  const list = [key];
  for (const evaluated of list) {
    const pair = kernel.pairs.get(evaluated);
    if (pair === void 0) continue;
    if (pairApplication(attempt.store, attempt.address) !== PAIR_APPLICABLE) continue;
    let outcome;
    const context = {
      address: attempt.address.slice(),
      tier: produced.tier === void 0 ? null : produced.tier,
      value: produced.after === void 0 ? void 0 : produced.after.value,
      attempt: attempt.ref,
      op: produced
    };
    enterCommitFrame(kernel, attempt.log);
    try {
      outcome = constraintInCommit(attempt.store, attempt.commit, () => pair.constraint(context));
    } catch (body) {
      throw markBodyThrow(body, attempt.address, attempt.log);
    } finally {
      leaveCommitFrame(kernel);
    }
    if (outcome === true) continue;
    if (attempt.appliedRepairs.includes(key) && repairOffered(outcome) === true) {
      attempt.terminalArm = CYCLE_ARM;
      return attempt.terminalArm;
    }
    attempt.terminalArm = attempt.appliedRepairs.includes(key) ? "KC-5" : "KC-6";
    return attempt.terminalArm;
  }
  return null;
}
function registrationRefusal(address, id, log2) {
  return {
    status: "ConstraintRefusedAtRegistration",
    segment: address.map((segment) => String(segment)).join("/"),
    container: "constraints",
    id,
    log: Array.isArray(log2) ? log2 : [],
    [KERNEL_REFUSAL]: true
  };
}
function closeRegistrationAttempt(kernel, attempt, landed, outcome = "failed", purged = null, owed = null) {
  let saveFailure = null;
  let composedOver = landed;
  if (outcome === "passed") {
    const opId = lastFileLanding(landed, purged);
    if (opId !== null) {
      const seam = attempt.store !== null && typeof attempt.store === "object" ? attempt.store[REGISTRATION_SAVE] : void 0;
      if (typeof seam === "function") {
        try {
          seam(opId);
        } catch (thrown) {
          saveFailure = thrown;
          outcome = "failed";
          composedOver = landingsOtherThan(landed, opId);
        }
      }
    }
  }
  if (outcome !== "passed") {
    const floor = composeRollback(kernel, attempt, composedOver);
    if (floor !== null) {
      append(
        attempt,
        "outcome",
        { pair: null, op: null },
        `the registration's rollback met the store's own ${floor.code} at ${floor.opId}`,
        null
      );
    }
  }
  attempt.status = "closed";
  const report2 = {
    attempt: attempt.ref,
    outcome,
    ops: attempt.ops.slice(),
    log: attempt.log,
    // **THE COMPOSITION'S STEPS, IN THE REPORT'S EXISTING `rollback` MEMBER** — `[]` on the passing arm, because
    // nothing is composed there and no member is minted on the report (`PIN-10` (iii)).
    rollback: attempt.rollback.slice()
  };
  attempt.report = report2;
  sealClosedReport(kernel, attempt.ref, report2);
  dropHandoff(kernel, report2);
  kernel.live.delete(attempt.ref.id);
  if (saveFailure !== null) throw saveFailure;
  if (outcome === "passed" && Array.isArray(owed) && owed.length > 0) {
    const channel = attempt.store !== null && typeof attempt.store === "object" ? attempt.store[REGISTRATION_DELIVER] : void 0;
    if (typeof channel === "function") channel(owed);
  }
  return report2;
}
function lastFileLanding(landed, purged) {
  const purging = Array.isArray(purged) ? purged : [];
  for (let index = landed.length - 1; index >= 0; index -= 1) {
    const op = landed[index];
    if (op === null || typeof op !== "object") continue;
    if (typeof op.opId !== "string" || op.opId.length === 0) continue;
    const tierless = op.tier === null || op.tier === void 0;
    let purges = false;
    for (let at = 0; at < purging.length; at += 1) {
      if (purging[at] === op.opId) {
        purges = true;
        break;
      }
    }
    if (op.tier !== "file" && tierless === false && purges === false) continue;
    return op.opId;
  }
  return null;
}
function landingsOtherThan(landed, opId) {
  const rest = [];
  for (let index = 0; index < landed.length; index += 1) {
    const op = landed[index];
    if (op !== null && typeof op === "object" && op.opId === opId) continue;
    appendOwn(rest, op);
  }
  return rest;
}
function remove(store, pair) {
  const kernel = kernelFor(store);
  if (pair === null || typeof pair !== "object" || Array.isArray(pair)) {
    refuse(
      KC.arg,
      "a removal's pair is a plain object carrying an `address` SET and a NON-EMPTY STRING id",
      []
    );
  }
  if (!Array.isArray(pair.address) || !inDomainId(pair.id)) {
    refuse(
      KC.arg,
      "a removal's pair is a plain object carrying an `address` SET and a NON-EMPTY STRING id",
      []
    );
  }
  const set = pair.address.length > 0 && Array.isArray(pair.address[0]) ? pair.address : [pair.address];
  for (const address of set) {
    if (!inDomainAddress(address)) {
      refuse(
        KC.arg,
        "a removal's pair carries an address outside the store's own address domain",
        []
      );
    }
  }
  const row = pairRowAt(kernel, set[0], pair.id);
  if (row === null) {
    refuse(KC.arg, `no constraint pair answers to '${pair.id}'`, [], set[0]);
  }
  const { key } = row;
  const home = kernel.handles.get(key);
  kernel.pairs.delete(key);
  kernel.handles.delete(key);
  const forget = store[/* @__PURE__ */ Symbol.for("provident-storeroom.forget-pair")];
  if (typeof forget === "function") forget.call(store, pair.id);
  if (home !== void 0) store.removeListener(home);
  return void 0;
}

// node_modules/@auspicion/provident-storeroom-js-wasm/src/entry/kernel-commit.mjs
function commit(store, address, tier, value) {
  const kernel = kernelFor(store);
  const held = inDomainAddress(address);
  if (held && attemptHeldAt(kernel, address)) {
    refuse(
      KC.attemptOpen,
      `a constraint attempt is already open at ${addressSpelling(address)}; it is disposed of by its own K-3 and by no other act`,
      [],
      address
    );
  }
  kernel.attempts += 1;
  const addressCopy = [];
  for (let i = 0; i < address.length; i += 1) appendOwn(addressCopy, address[i]);
  const joined = commitLogInFlight(kernel);
  const commitLog2 = joined === null ? [] : joined;
  const attempt = {
    ref: { id: `attempt-${kernel.attempts}` },
    store,
    address: addressCopy,
    tier,
    value,
    commit,
    // THE WRITE'S OWN RETURNED SET, HELD ON THE ATTEMPT ITSELF: the failing arm's discard reads it and
    // never a derivation from the attempt's address (`attempt-lifecycle.md §3` item 8: the failing arm
    // reads `triggered` as the store's returned set VERBATIM).
    write: null,
    ops: [],
    // THE COMMIT'S OWN LIST, BY REFERENCE (`D-53`): the attempt holds a reference to it and mints no second one.
    log: commitLog2,
    ran: [],
    appliedRepairs: [],
    rollback: [],
    checkpoint: null,
    // `A117` (D5): THE IDENTITIES THIS ATTEMPT'S PASSES CHECKED OFF, in the order the check-offs were
    // taken — the finding the passing arm publishes onto the record (`publishCheckedOff`) so that the
    // terminal arm resolves each the way the residue is resolved and delivers the firing a registration
    // at that identity's address still owes (`CHECKED_OFF` above). It is the ATTEMPT'S OWN and never the
    // record's: no `CommitRecord` member is added (`A117` (D6)).
    checkedOff: [],
    // **⟶ ADDED 2026-11-01 — `D-104`: THE HANDLES THIS ATTEMPT'S REPAIRS' WRITES RETURNED, AND NOTHING
    // ELSE** (`docs/L1/repair-listener-delivery.md` §3.5, §5, §8's `js-constraints` row for this file). **IT IS
    // THE ATTEMPT'S OWN AND NEVER THE RECORD'S** (`A117` (D6)): no `CommitRecord` member is added, the record keeps
    // its four members and every census of it moves by nothing, and this object is not a record a consumer holds.
    // **IT IS MINTED EMPTY AT THIS MINT AND AT `commitRemoval`'s**, appended by the repair arm beside its merge
    // (`kernel-attempt.mjs`), **read by `terminal`'s discard filter and by nothing else**: the failing arm's
    // removal is the union of the failed write's own returned set and these sets, so a merged listener that the
    // failed write never returned loses its entry there too.
    repairTriggered: [],
    // **⟶ ADDED 2026-11-01 — `D-105`: THE PAIR HANDLES THIS ATTEMPT'S REPAIRS' WRITES TRIGGERED, AND NOTHING
    // ELSE** (`docs/L1/op-free-repair-credit.md` §3.3 `JN-1`; `strata/decisions.md` · `D-105` item `3`: *"the only
    // supported route for repairs is with the commit id so that its triggers can be joined to the commit and the
    // constraint battery run again over them"*). **IT IS THE ATTEMPT'S OWN AND NEVER THE RECORD'S** (`A117` (D6)):
    // one internal member beside `repairTriggered`, **`record.triggered` UNMOVED**, and no member added to the
    // record or to the product. **IT IS MINTED EMPTY AT THIS MINT AND AT `commitRemoval`'s**, filled at the merge
    // seat (`kernel-attempt.mjs`) by `D-69`'s one membership test — a CARRIED PAIR's `id` joins here and never
    // `pending` — **and read by the pass's own snapshot** (`pairsTriggered`'s second argument), so **the pairs a
    // repair's edit fires are asked by the commit's next battery**.
    repairPaired: [],
    status: "open",
    report: null
  };
  const record = {
    attempt: attempt.ref,
    op: null,
    triggered: [],
    // `kernel-surface.md §2.1` item 2 — THE FOURTH MEMBER, AS `A: docs/decisions.md` · `A112` RE-SPELLS
    // IT: "`pending` IS THE WHOLE RETURNED SET ... THE KERNEL WRITES THE ENTIRE RETURNED SET OF
    // TRIGGERED CONSTRAINTS AS `pending` AND CHECKS EACH OFF AS IT PASSES", and sifting a subset out of
    // the returned set is UNNECESSARY AND UNLAWFUL. `K-2` is the caller's own verb call and the kernel
    // invokes no pair in its window here, so EVERY handle this write returned stands in the member at
    // this instant; a handle whose pair a LATER pass evaluates leaves it only by being checked off as it
    // passes (`releasePending`), and where the write failed the registered constraints at its landing
    // "its set is DISCARDED rather than carried, so its handles appear in `triggered` and in `pending`
    // NEVER" (`attempt-lifecycle.md §2.4` item 8 (i) (5), the discard rule's one home).
    pending: []
  };
  attempt.record = record;
  Object.defineProperty(record, COMMIT_LOG, {
    value: commitLog2,
    enumerable: false,
    writable: false,
    configurable: true
  });
  let written;
  try {
    written = store.write(address, tier, value, record);
  } catch (refusal) {
    throw refusal;
  }
  attempt.write = written;
  attempt.ops = [written.op];
  kernel.live.set(attempt.ref.id, attempt);
  record.op = written.op;
  record.triggered = written.triggered;
  record.pending = written.triggered.slice();
  return record;
}

// node_modules/@auspicion/provident-storeroom-js-wasm/src/entry/kernel-attempt.mjs
var BUMP_MARK = /* @__PURE__ */ Symbol.for("provident-storeroom.bump-mark");
var COMMIT_SCOPE = /* @__PURE__ */ Symbol.for("provident-storeroom.commit-scope");
var RESTART_DRAIN = /* @__PURE__ */ Symbol.for("provident-storeroom.restart-drain");
var RESTART_REFUSAL = /* @__PURE__ */ Symbol.for("provident-storeroom.restart-refusal");
var COMPENSATING = /* @__PURE__ */ Symbol.for("provident-storeroom.compensating-rollback");
function terminalComposed(kernel, attempt, status, message) {
  kernel[COMPENSATING] = true;
  try {
    terminal(kernel, attempt, status, message);
  } finally {
    kernel[COMPENSATING] = false;
  }
}
var EXTERNAL_CALL3 = /* @__PURE__ */ Symbol.for("provident-storeroom.external-call");
function repairInCommit2(store, commit2, run, invocation) {
  const channel = store !== null && typeof store === "object" ? store[EXTERNAL_CALL3] : void 0;
  if (typeof channel === "function") {
    invocation.bracketed = true;
    return channel(run, commit2);
  }
  return run();
}
function constraintInCommit2(store, commit2, run) {
  const channel = store !== null && typeof store === "object" ? store[EXTERNAL_CALL3] : void 0;
  if (typeof channel === "function") return channel(run, commit2);
  return run();
}
var REPAIR_LEG2 = /* @__PURE__ */ Symbol.for("provident-storeroom.repair-leg");
function repairLegs2(store, kernel, invocation, attemptsBefore) {
  if (invocation.bracketed !== true) return [];
  if (kernel.attempts !== attemptsBefore) return [];
  const channel = store !== null && typeof store === "object" ? store[REPAIR_LEG2] : void 0;
  if (typeof channel !== "function") return [];
  try {
    const legs = Reflect.apply(channel, store, []);
    return Array.isArray(legs) ? legs : [];
  } catch (unanswered) {
    return [];
  }
}
function runAttempt(store, commitRecord) {
  const scope = store !== null && typeof store === "object" ? store[COMMIT_SCOPE] : void 0;
  if (typeof scope !== "function") {
    refuse(
      KC.arg,
      "the store this constraint attempt would be run against carries no commit-scope channel, so there is no open commit a constraint could be checked in",
      []
    );
  }
  return scope(() => {
    let report2;
    try {
      report2 = passInCommitScope(store, commitRecord);
    } catch (thrown) {
      return drainFailingPass(store, commitRecord, thrown);
    }
    const sealed = sealHandoff(drainRestart(store, report2), commitLogInFlight(kernelFor(store)) !== null);
    dropHandoff(kernelFor(store), sealed);
    return sealed;
  }, commitRecord);
}
function drainFailingPass(store, commitRecord, thrown) {
  const closed = commitRecord !== null && typeof commitRecord === "object" && commitRecord.attempt !== null && typeof commitRecord.attempt === "object" ? kernelFor(store).closed.get(commitRecord.attempt) : void 0;
  if (closed === void 0) throw thrown;
  const answered = drainRestart(store, closed);
  sealHandoff(answered, commitLogInFlight(kernelFor(store)) !== null);
  const restarted = answered !== null && typeof answered === "object" ? answered[RESTART_REFUSAL] : void 0;
  dropHandoff(kernelFor(store), answered);
  if (restarted !== void 0 && isKernelRefusal(thrown) === true) throw restarted;
  throw thrown;
}
function drainRestart(store, report2) {
  const drain = store !== null && typeof store === "object" ? store[RESTART_DRAIN] : void 0;
  if (typeof drain !== "function") return report2;
  return drain(report2);
}
function passInCommitScope(store, commitRecord) {
  const kernel = kernelFor(store);
  const id = commitAttemptIdOf(commitRecord);
  const attempt = kernel.live.get(id);
  if (attempt === void 0) {
    refuse(KC.arg, `no open constraint attempt answers to ${id}`, []);
  }
  if (attempt.store !== store) {
    refuse(
      KC.arg,
      `no open constraint attempt answers to ${id}: it was opened through another store instance`,
      []
    );
  }
  if (attempt.status === "running") {
    refuse(
      KC.attemptOpen,
      `the constraint attempt at ${addressSpelling(attempt.address)} is already running`,
      [],
      attempt.address
    );
  }
  attempt.status = "running";
  const terminalArm2 = runToCompletion(kernel, attempt);
  if (terminalArm2 !== null) {
    terminalComposed(kernel, attempt, terminalArm2.status, terminalArm2.message);
    settleArm(store, attempt);
    refuse(attempt.throwState, attempt.throwMessage, attempt.log, attempt.address);
  }
  const closed = close(kernel, attempt, "passed");
  bumpMark(store);
  publishCheckedOff(attempt);
  if (attempt.record !== void 0) {
    attempt.record[SETTLED_ON_THE_PASSING_ARM] = true;
  }
  try {
    settleArm(store, attempt);
  } catch (saveFailure) {
    if (attempt.record === void 0 || attempt.record[SAVE_FAILED_AT_THE_TERMINAL_ARM] !== saveFailure) {
      throw saveFailure;
    }
    attempt.checkpoint = null;
    terminalComposed(
      kernel,
      attempt,
      KC.saveFailed,
      typeof saveFailure.message === "string" ? saveFailure.message : `the attempt's own save at ${addressSpelling(attempt.address)} failed`
    );
    throw saveFailure;
  }
  append(
    attempt,
    "commit",
    { pair: null, op: attempt.ops[attempt.ops.length - 1] },
    `every constraint registered at ${addressSpelling(attempt.address)} passed; the commit stands`
  );
  return closed;
}
function bumpMark(store) {
  const bump = store !== null && typeof store === "object" ? store[BUMP_MARK] : void 0;
  if (typeof bump !== "function") return void 0;
  try {
    return Reflect.apply(bump, store, []);
  } catch (unanswered) {
    return void 0;
  }
}
function settleArm(store, attempt) {
  const record = attempt.record;
  if (record === void 0) return;
  if (typeof store[TERMINAL_ARM] === "function") store[TERMINAL_ARM](record);
}
function runToCompletion(kernel, attempt) {
  for (; ; ) {
    const landing = attempt.ops[attempt.ops.length - 1];
    const run = evaluate(kernel, attempt, landing);
    if (run.terminal !== null) return run.terminal;
    if (!run.rerun) return null;
  }
}
function evaluate(kernel, attempt, landing) {
  const stored = attempt.record === void 0 ? void 0 : attempt.record.triggered;
  const list = pairsTriggered(kernel, stored, attempt.repairPaired);
  const commitName = attempt.record === void 0 ? attempt.name : attempt.record;
  if (list !== void 0) {
    for (const key of list) {
      const pair = kernel.pairs.get(key);
      if (pair === void 0) continue;
      if (!pairAppliesAt(attempt.store, pair)) continue;
      const op = landing;
      const context = {
        address: attempt.address.slice(),
        attempt: attempt.ref,
        op,
        tier: op.tier === void 0 ? null : op.tier,
        value: op.after === void 0 ? void 0 : op.after.value
      };
      append(attempt, "constraint-check", { pair, op }, `the evaluation of ${pair.id}`);
      const check = attempt.log[attempt.log.length - 1];
      let outcome;
      enterCommitFrame(kernel, attempt.log);
      try {
        outcome = constraintInCommit2(attempt.store, commitName, () => pair.constraint(context));
      } catch (body) {
        withdraw(attempt, check);
        terminalComposed(kernel, attempt, null, boundedEntryMessage(
          `the constraint ${pair.id} threw; the attempt is closed \u2014 the value it threw was `,
          throwableForm(body),
          ""
        ));
        throw markBodyThrow(body, attempt.address, attempt.log);
      } finally {
        leaveCommitFrame(kernel);
      }
      let text;
      let repair = null;
      if (outcome === true) {
        text = `the constraint ${pair.id} passed at ${addressSpelling(attempt.address)}`;
      } else if (outcome !== null && typeof outcome === "object" && Object.hasOwn(outcome, "message")) {
        const outcomeMessage = ownMember(outcome, "message");
        text = typeof outcomeMessage === "string" && outcomeMessage.length > 0 ? outcomeMessage : unrecognized(pair);
        const outcomeRepair = ownMember(outcome, "repair");
        if (typeof outcomeRepair === "function") repair = outcomeRepair;
      } else {
        text = unrecognized(pair);
      }
      check.message = text;
      const ran = attempt.ran.includes(key);
      if (!ran) appendOwn(attempt.ran, key);
      if (outcome === true) continue;
      if (repair === null) {
        if (ran) {
          return {
            terminal: attempt.appliedRepairs.includes(key) ? {
              status: KC.repairRepeat,
              message: `the pair ${pairSpelling(pair)} violated a re-run and its repair had already been applied`
            } : {
              status: KC.repeat,
              message: `the pair ${pairSpelling(pair)} violated a re-run and no repair had been applied to it`
            },
            rerun: false
          };
        }
        return { terminal: { status: KC.violated, message: text }, rerun: false };
      }
      if (ran && !attempt.appliedRepairs.includes(key)) {
        return {
          terminal: {
            status: KC.repeat,
            message: `the pair ${pairSpelling(pair)} violated a re-run and no repair had been applied to it`
          },
          rerun: false
        };
      }
      if (ran) {
        return {
          terminal: {
            status: KC.repairRepeat,
            message: `the pair ${pairSpelling(pair)} violated a re-run and its repair had already been applied`
          },
          rerun: false
        };
      }
      append(attempt, "repair-run", { pair, op }, "the pair's repair was attempted");
      const entry = attempt.log[attempt.log.length - 1];
      let result;
      const repairContext = {
        address: attempt.address.slice(),
        id: pair.id,
        op,
        tier: context.tier,
        value: context.value,
        // **⟶ ADDED 2026-10-15 (`surface.md §2.11` clause 6; the architect's ruling of 2026-10-15;
        // `kernel-surface.md §2.3` item 2).** **THE REPAIR IS PASSED THE COMMIT IT IS PART OF**, and it is
        // passed THE ONE OBJECT THIS CALL HANDS IT — the context itself — *"so that they can make their
        // own write call use that commit"*: *"Repair functions are returned by the constraint that they
        // are triggered by. As externally-provided code, they should be using the package surface
        // functions, which means they will need to be passed the commit they are part of so that they can
        // make their own write call use that commit."* **THE FORM IS THE ONE `write`'s FOURTH POSITION
        // ADMITS** (`ORDINAL CORRECTED 2026-10-21`: the old `"fifth"` was the retired
        // `call(instance, verb, args)` dispatcher's ARRAY frame, deleted at
        // `export-set-and-dispatch.md §2`; `write`'s commit position is the FOURTH of the method's four,
        // `surface.md §2.2`'s `a.write(address, tier, value, commit?)`): **its class test is *"an object
        // position is a record position only where it CARRIES A
        // `pending` MEMBER whose value is present and not `undefined`"* (`§2.4` item 9 (g) item 1), and the
        // member this context carries is THE COMMIT'S OWN `pending`, VERBATIM — the record `K-2` returned,
        // the one `attempt.record` names, so the repair's write passes THE CONTEXT and the position reads
        // the commit it stands for. **IT IS A CLASS TEST AND NEVER AN IDENTITY TEST** (the position's own
        // clause), so a fresh list is handed and the record's own member is not aliased. **NO MEMBER OF
        // THE DECLARED FIVE IS MOVED**: `address` · `id` · `op` · `tier` · `value` stand as `§2.3` item 2
        // prints them, and the commit is carried beside them.
        pending: attempt.record === void 0 ? [] : attempt.record.pending.slice()
      };
      const invocation = { bracketed: false };
      const attemptsBefore = kernel.attempts;
      try {
        enterCommitFrame(kernel, attempt.log);
        result = repairInCommit2(attempt.store, commitName, () => repair(repairContext), invocation);
      } catch (body) {
        const bodyStatus = body !== null && typeof body === "object" ? ownMember(body, "status") : void 0;
        const storeCode = body !== null && typeof body === "object" && isKernelRefusal(body) === false && typeof bodyStatus === "string" && bodyStatus.length > 0 && !KC_TOKENS.includes(bodyStatus) ? bodyStatus : null;
        if (storeCode !== null) {
          entry.message = `the repair ${pair.id} was attempted and the store refused its own edit \u2014 the store's answer is ${storeCode}`;
          terminalComposed(kernel, attempt, KC.repairFailed, entry.message);
          refuse(attempt.throwState, attempt.throwMessage, attempt.log, attempt.address);
        }
        terminalComposed(kernel, attempt, KC.repairFailed, `the repair ${pair.id} threw; the attempt is closed`);
        throw body;
      } finally {
        leaveCommitFrame(kernel);
      }
      const okMember = result !== null && typeof result === "object" ? ownMember(result, "ok") : void 0;
      const messageMember = result !== null && typeof result === "object" ? ownMember(result, "message") : void 0;
      if (okMember === false && typeof messageMember === "string" && messageMember.length > 0) {
        entry.message = messageMember;
        return { terminal: { status: KC.repairFailed, message: messageMember }, rerun: false };
      }
      const legs = repairLegs2(attempt.store, kernel, invocation, attemptsBefore);
      const landed = [];
      for (let i = 0; i < legs.length; i += 1) {
        const leg = legs[i];
        if (leg === null || typeof leg !== "object") continue;
        const legOp = ownMember(leg, "op");
        if (legOp === null || typeof legOp !== "object") continue;
        const legOpId = ownMember(legOp, "opId");
        if (typeof legOpId !== "string" || legOpId.length === 0) continue;
        appendOwn(landed, legOp);
      }
      if (landed.length === 0) {
        const carried = `the repair ${pair.id} produced no op at ${addressSpelling(attempt.address)}`;
        entry.message = carried;
        return { terminal: { status: KC.repairFailed, message: carried }, rerun: false };
      }
      const produced = landed[landed.length - 1];
      entry.opId = produced.opId;
      entry.message = `the repair ${pair.id} landed ${produced.opId}`;
      for (let i = 0; i < landed.length; i += 1) {
        let held = false;
        for (let seen = 0; seen < attempt.ops.length; seen += 1) {
          const opHeld = attempt.ops[seen];
          if (opHeld !== null && typeof opHeld === "object" && opHeld.opId === landed[i].opId) {
            held = true;
            break;
          }
        }
        if (held === false) appendOwn(attempt.ops, landed[i]);
      }
      appendOwn(attempt.appliedRepairs, key);
      mergeRepairListeners(kernel, attempt, legs);
      releasePending(kernel, attempt, list);
      return { terminal: null, rerun: true };
    }
  }
  releasePending(kernel, attempt, list);
  if (sameAddress(landing.address, attempt.address)) attempt.checkpoint = landing.opId;
  return { terminal: null, rerun: false };
}
function releasePending(kernel, attempt, keys) {
  const record = attempt.record;
  if (record === void 0 || keys === void 0) return;
  for (const key of keys) {
    const handle2 = kernel.handles.get(key);
    if (handle2 === void 0) continue;
    record.pending = record.pending.filter((entry) => entry.handle !== handle2);
  }
}
function mergeRepairListeners(kernel, attempt, legs) {
  const record = attempt.record;
  if (record === void 0) return;
  const pending = record.pending;
  if (!Array.isArray(pending)) return;
  const repairTriggered = attempt.repairTriggered;
  const repairPaired = attempt.repairPaired;
  const commitSet = record.triggered;
  for (let i = 0; i < legs.length; i += 1) {
    const leg = legs[i];
    if (leg === null || typeof leg !== "object") continue;
    const elements = ownMember(leg, "triggered");
    if (!Array.isArray(elements)) continue;
    for (let e = 0; e < elements.length; e += 1) {
      const element = elements[e];
      if (element === null || typeof element !== "object") continue;
      const handle2 = ownMember(element, "handle");
      if (handle2 === void 0) continue;
      if (Array.isArray(repairTriggered)) appendOwn(repairTriggered, handle2);
      if (carriedPairHandle(kernel, handle2)) {
        if (!Array.isArray(repairPaired)) continue;
        if (Array.isArray(commitSet) && triggeredNames(commitSet, handle2)) continue;
        if (triggeredNames(repairPaired, handle2)) continue;
        appendOwn(repairPaired, { handle: handle2, address: ownMember(element, "address") });
        continue;
      }
      if (pendingNames(pending, handle2)) continue;
      appendOwn(pending, { handle: handle2, address: ownMember(element, "address") });
    }
  }
}
function carriedPairHandle(kernel, handle2) {
  const adopted = kernel.handles;
  for (const value of adopted.values()) {
    if (value === handle2) return true;
  }
  return false;
}
function pendingNames(pending, handle2) {
  for (let i = 0; i < pending.length; i += 1) {
    const entry = pending[i];
    if (entry === null || typeof entry !== "object") continue;
    if (entry.handle === handle2) return true;
  }
  return false;
}
function publishCheckedOff(attempt) {
  return attempt;
}
function unrecognized(pair) {
  return `the constraint ${pair.id} returned a value outside the three declared outcome arms at ${addressSpelling(pair.addresses[0])}`;
}

// node_modules/@auspicion/provident-storeroom-js-wasm/storeroom_js_binding.js
var cachedTextDecoder = new TextDecoder("utf-8", { ignoreBOM: true });
cachedTextDecoder.decode();
var cachedTextEncoder = new TextEncoder();
if (!("encodeInto" in cachedTextEncoder)) {
  cachedTextEncoder.encodeInto = function(arg, view) {
    const buf = cachedTextEncoder.encode(arg);
    view.set(buf);
    return {
      read: arg.length,
      written: buf.length
    };
  };
}

// node_modules/@auspicion/provident-storeroom-js-wasm/src/entry/refusal.mjs
function fail(refusal, log2, address) {
  if (refusal === null || typeof refusal !== "object") {
    throw refusal;
  }
  const status = ownMember2(refusal, "status");
  const message = ownMember2(refusal, "message");
  if (typeof status !== "string" || typeof message !== "string") {
    throw refusal;
  }
  refusal = { status, message };
  throw {
    status: refusal.status,
    message: refusal.message,
    log: refusalLog(log2),
    address: refusalAddress(address)
  };
}
function refusalAddress(address) {
  if (Array.isArray(address) === false) return null;
  const segments = [];
  for (let i = 0; i < address.length; i += 1) appendOwn2(segments, address[i]);
  return segments;
}
function ownMember2(value, name) {
  const descriptor = Object.getOwnPropertyDescriptor(value, name);
  if (descriptor === void 0 || !Object.hasOwn(descriptor, "value")) return void 0;
  return descriptor.value;
}
function refusalLog(log2) {
  return Array.isArray(log2) ? log2 : [];
}
function appendOwn2(list, value) {
  Object.defineProperty(list, list.length, {
    value,
    writable: true,
    enumerable: true,
    configurable: true
  });
  return list;
}

// node_modules/@auspicion/provident-storeroom-js-wasm/src/entry/class-instrument.mjs
var instrument = null;
var carrierInstrument = null;
function installClassInstrument(fn, carrierFn) {
  if (typeof fn !== "function") {
    throw new TypeError("installClassInstrument: the class-decision instrument is a function");
  }
  if (typeof carrierFn !== "function") {
    throw new TypeError("installClassInstrument: the carrier class-decision instrument is a function");
  }
  instrument = fn;
  carrierInstrument = carrierFn;
}
function isProxyOf(value) {
  return instrument === null ? false : instrument(value) === true;
}

// node_modules/@auspicion/provident-storeroom-js-wasm/src/entry/class-decision.mjs
var OBJECT_PROTO_STANDARD_NAMES = [
  "constructor",
  "__defineGetter__",
  "__defineSetter__",
  "hasOwnProperty",
  "__lookupGetter__",
  "__lookupSetter__",
  "isPrototypeOf",
  "propertyIsEnumerable",
  "toString",
  "valueOf",
  "__proto__",
  "toLocaleString"
];
var ARRAY_PROTO_STANDARD_NAMES = [
  "length",
  "constructor",
  "at",
  "concat",
  "copyWithin",
  "fill",
  "find",
  "findIndex",
  "findLast",
  "findLastIndex",
  "lastIndexOf",
  "pop",
  "push",
  "reverse",
  "shift",
  "unshift",
  "slice",
  "sort",
  "splice",
  "includes",
  "indexOf",
  "join",
  "keys",
  "entries",
  "values",
  "forEach",
  "filter",
  "flat",
  "flatMap",
  "map",
  "every",
  "some",
  "reduce",
  "reduceRight",
  "toReversed",
  "toSorted",
  "toSpliced",
  "with",
  "toLocaleString",
  "toString"
];
var ARRAY_PROTO_STANDARD_SYMBOL_DESCRIPTIONS = ["Symbol.iterator", "Symbol.unscopables"];
function plainProtoNames(allowance) {
  const names = Object.getOwnPropertyNames(Object.prototype);
  if (!spendGuardRead(allowance, 1 + names.length)) return null;
  return names;
}
function arrayProtoNames(allowance) {
  const names = Object.getOwnPropertyNames(Array.prototype);
  if (!spendGuardRead(allowance, 1 + names.length)) return null;
  return names;
}
function symbolDescription(symbol) {
  const spelled = String(symbol);
  let description = "";
  for (let i = 7; i < spelled.length - 1; i += 1) description += spelled[i];
  return description;
}
function arrayProtoSymbols(allowance) {
  const symbols = Object.getOwnPropertySymbols(Array.prototype);
  const descriptions = [];
  for (let i = 0; i < symbols.length; i += 1) appendOwn2(descriptions, symbolDescription(symbols[i]));
  if (!spendGuardRead(allowance, 1 + symbols.length)) return null;
  return descriptions;
}
function referenceSet(standardMembers, liveCensus, allowance) {
  if (liveCensus === null) return null;
  const reference = [];
  for (let i = 0; i < standardMembers.length; i += 1) {
    const member = standardMembers[i];
    for (let j = 0; j < liveCensus.length; j += 1) {
      if (liveCensus[j] === member) {
        appendOwn2(reference, member);
        break;
      }
    }
  }
  return reference;
}
function isStandardObjectPrototype(proto, allowance, linkInstrument = isProxyOf) {
  if (proto === null) return false;
  if (linkInstrument(proto)) return false;
  let names;
  try {
    if (!spendGuardRead(allowance, 1)) return false;
    if (Object.getPrototypeOf(proto) !== null) return false;
    names = Object.getOwnPropertyNames(proto);
  } catch {
    return false;
  }
  if (!spendGuardRead(allowance, 1 + names.length)) return false;
  const reference = referenceSet(OBJECT_PROTO_STANDARD_NAMES, plainProtoNames(allowance), allowance);
  if (reference === null) return false;
  for (let i = 0; i < reference.length; i += 1) {
    const name = reference[i];
    let carried = false;
    for (let j = 0; j < names.length; j += 1) {
      if (names[j] === name) {
        carried = true;
        break;
      }
    }
    if (!carried) return false;
  }
  return true;
}
function protoClass(value, linkInstrument = isProxyOf) {
  const proto = Object.getPrototypeOf(value);
  if (proto === null) return "null";
  return isStandardObjectPrototype(proto, void 0, linkInstrument) ? proto === Object.prototype ? "plain" : "foreign" : "class";
}
function arrayClass(value, allowance) {
  const proto = Object.getPrototypeOf(value);
  if (proto === null) return "null";
  if (isProxyOf(proto)) return "class";
  let names;
  let symbols;
  let above;
  try {
    names = Object.getOwnPropertyNames(proto);
    const ownSymbols = Object.getOwnPropertySymbols(proto);
    symbols = [];
    for (let i = 0; i < ownSymbols.length; i += 1) appendOwn2(symbols, symbolDescription(ownSymbols[i]));
    above = Object.getPrototypeOf(proto);
  } catch {
    return "class";
  }
  if (!spendGuardRead(allowance, 1 + names.length)) return "class";
  if (!spendGuardRead(allowance, 1 + symbols.length)) return "class";
  if (!spendGuardRead(allowance, 1)) return "class";
  if (!isStandardObjectPrototype(above, allowance)) return "class";
  const liveNames = arrayProtoNames(allowance);
  if (liveNames === null) return "class";
  const arrayNames = referenceSet(ARRAY_PROTO_STANDARD_NAMES, liveNames, allowance);
  const liveSymbols = arrayProtoSymbols(allowance);
  if (liveSymbols === null) return "class";
  const arraySymbols = referenceSet(ARRAY_PROTO_STANDARD_SYMBOL_DESCRIPTIONS, liveSymbols, allowance);
  for (let i = 0; i < arrayNames.length; i += 1) {
    const name = arrayNames[i];
    let carried = false;
    for (let j = 0; j < names.length; j += 1) {
      if (names[j] === name) {
        carried = true;
        break;
      }
    }
    if (!carried) return "class";
  }
  for (let i = 0; i < arraySymbols.length; i += 1) {
    const description = arraySymbols[i];
    let carried = false;
    for (let j = 0; j < symbols.length; j += 1) {
      if (symbols[j] === description) {
        carried = true;
        break;
      }
    }
    if (!carried) return "class";
  }
  return proto === Array.prototype ? "plain" : "foreign";
}
function classSpelling(value) {
  if (value === null) return "null";
  if (value === void 0) return "undefined";
  const kind = typeof value;
  if (kind !== "object" && kind !== "function") return `a ${kind}`;
  if (isProxyOf(value)) return "a Proxy";
  if (Array.isArray(value)) return arrayClass(value) === "class" ? "a class extending Array" : "an Array";
  if (kind === "function") return "a function";
  return protoClass(value) === "class" ? "a class instance or another prototype-carrying non-plain object" : "a plain object";
}
function targetSpelling(value) {
  try {
    if (typeof value === "bigint") return `${value}n`;
    if ((typeof value === "object" || typeof value === "function") && value !== null && isProxyOf(value)) {
      return classSpelling(value);
    }
    return String(value);
  } catch {
    return classSpelling(value);
  }
}
function spendGuardPosition(allowance, positions) {
  if (positions > allowance.positions) {
    allowance.positions = 0;
    return false;
  }
  allowance.positions -= positions;
  return true;
}
function spendGuardRead(allowance, reads) {
  if (allowance === null || allowance === void 0) return true;
  return spendGuardPosition(allowance, reads);
}

// node_modules/@auspicion/provident-storeroom-js-wasm/src/entry/addon-slot.mjs
var addon = null;
var addonArm = null;
var loadPath = null;
var INJECTED_ABSENT_SUBJECT = "bindings";
function loadAddon() {
  if (loadPath === null) return;
  const answered = loadPath.loadAddon();
  addon = answered.addon;
  addonArm = answered.arm;
}
function absentSubject() {
  return loadPath === null ? INJECTED_ABSENT_SUBJECT : loadPath.absentSubject();
}
function artefactPath() {
  return loadPath === null ? INJECTED_ABSENT_SUBJECT : loadPath.artefactPath();
}
function addonLoadMessage() {
  loadAddon();
  const subject = absentSubject();
  if (addon !== null && typeof addon.errorMessage === "function") {
    return addon.errorMessage("FilePathUnreachable", subject);
  }
  return generatorFilePathUnreachable(subject);
}
function generatorFilePathUnreachable(subject) {
  return `'${subject}' is not reachable at construction, the path must exist or the application must be able to write it`;
}
function withAddon() {
  loadAddon();
  if (addonArm !== null) fail(addonArm);
  if (addon === null) {
    if (loadPath === null) {
      throw new TypeError(
        "storeCreate: no bindings are installed, and the first position is the object this package's initSync answers"
      );
    }
    fail({ status: "FilePathUnreachable", message: addonLoadMessage() });
  }
  return addon;
}
function spellDottedContainer(container) {
  let spelled = "";
  for (let i = 0; i < container.length; i += 1) {
    spelled += i === 0 ? String(container[i]) : `.${String(container[i])}`;
  }
  return spelled;
}
function boundaryReject(status, subject, clause, container, token) {
  const addon_ = withAddon();
  if (typeof addon_.errorMessage !== "function") {
    fail({ status: "FilePathUnreachable", message: generatorFilePathUnreachable(artefactPath()) });
  }
  const where = container === void 0 ? void 0 : spellDottedContainer(container);
  const generated = token === void 0 ? where === void 0 ? addon_.errorMessage(status, subject) : addon_.errorMessage(status, subject, where) : addon_.errorMessage(status, subject, where, token);
  fail({ status, message: `${generated}, ${clause}` });
}

// node_modules/@auspicion/provident-storeroom-js-wasm/src/entry/kernel-loader.mjs
var resolver = null;
function installKernelResolver(fn) {
  if (typeof fn !== "function") {
    throw new TypeError("installKernelResolver: the kernel resolver is a function");
  }
  resolver = fn;
}

// node_modules/@auspicion/provident-storeroom-js-wasm/src/entry/carrier.mjs
function encodeOpId(opId) {
  if (opId === void 0) return { k: "U" };
  if (opId === null) return { k: "N" };
  if (typeof opId === "string") return { k: "s", v: opId };
  if (typeof opId === "number") return { k: "D", v: opId };
  boundaryReject(
    "AddressMalformed",
    // `OpIdArg` rows 3–6's own declared code, carried and never minted (`DD-40`)
    targetSpelling(opId),
    // item 5 (a): the non-segment target printed as its OWN value
    `the rollback's opId is ${classSpelling(opId)}, and an op id is a non-empty string`
  );
  return { k: "U" };
}

// node_modules/@auspicion/provident-storeroom-js-wasm/src/entry/frame.mjs
function decodeSegment(segment) {
  if (typeof segment === "object" && segment !== null) {
    if (segment.bad === "null") return null;
    if (segment.bad === "undefined") return void 0;
    if (segment.bad === "bool") return false;
    if (segment.bad === "array") return [];
    if (segment.bad === "function") return () => {
    };
    return {};
  }
  return segment;
}
function decodeSegments(segments) {
  const decoded = [];
  for (let i = 0; i < segments.length; i += 1) appendOwn2(decoded, decodeSegment(segments[i]));
  return decoded;
}

// node_modules/@auspicion/provident-storeroom-js-wasm/src/entry/state.mjs
var BODY_FAILURES_EMPTY = Object.freeze({});
var RETURNED_VALUES_EMPTY = Object.freeze({});
var RESTART_CONSUMER = null;
function installRestartConsumer(consumer) {
  RESTART_CONSUMER = consumer;
}
var EXTERNAL_CALL4 = /* @__PURE__ */ Symbol.for("provident-storeroom.external-call");
var EXTERNAL_COMMIT = void 0;
var EXTERNAL_DEPTH = 0;
function externalCall2(store, run) {
  const channel = store !== null && typeof store === "object" ? store[EXTERNAL_CALL4] : void 0;
  if (typeof channel === "function") return channel(run);
  return run();
}
var ATTEMPT_INDEX = /* @__PURE__ */ new WeakMap();
function attemptIndex(store) {
  let index = ATTEMPT_INDEX.get(store);
  if (index === void 0) {
    index = { open: 0, observers: [], windows: [], marks: [], externalAt: [], windowSeq: 0 };
    ATTEMPT_INDEX.set(store, index);
  }
  return index;
}
function currentWindow(store) {
  const windows = attemptIndex(store).windows;
  return windows.length === 0 ? 0 : windows[windows.length - 1];
}
function windowMark(store) {
  const index = attemptIndex(store);
  if (index.windows.length === 0) return void 0;
  return index.marks[index.marks.length - 1];
}
function journalMarkAtOpening(store) {
  try {
    const addon_ = withAddon();
    return Reflect.apply(addon_.journalMark, store, []);
  } catch (unanswered) {
    return void 0;
  }
}
function openCommit(store, commit2) {
  const index = attemptIndex(store);
  const named = commit2 !== void 0 ? commit2 : EXTERNAL_COMMIT;
  if (index.open > 0) {
    if (named !== void 0) return false;
    const at = index.externalAt.length === 0 ? 0 : index.externalAt[index.externalAt.length - 1];
    if (EXTERNAL_DEPTH <= at) return false;
  }
  index.open += 1;
  index.windowSeq += 1;
  appendOwn2(index.windows, index.windowSeq);
  appendOwn2(index.marks, journalMarkAtOpening(store));
  appendOwn2(index.externalAt, EXTERNAL_DEPTH);
  const observers = index.observers;
  const copied = [];
  for (let i = 0; i < observers.length; i += 1) appendOwn2(copied, observers[i]);
  for (let i = 0; i < copied.length; i += 1) copied[i]();
  return true;
}
function closeCommit(store, opened) {
  if (!opened) return;
  const index = attemptIndex(store);
  index.open -= 1;
  const kept = [];
  const keptAt = [];
  const keptMark = [];
  for (let i = 0; i + 1 < index.windows.length; i += 1) {
    appendOwn2(kept, index.windows[i]);
    appendOwn2(keptAt, index.externalAt[i]);
    appendOwn2(keptMark, index.marks[i]);
  }
  index.windows = kept;
  index.externalAt = keptAt;
  index.marks = keptMark;
}
var INSTANCES = /* @__PURE__ */ new WeakMap();
var STORE_RETIREMENT = new FinalizationRegistry((storeIndex) => {
  try {
    withAddon().storeRelease(storeIndex);
  } catch {
  }
});
function notFoundRendering(refusal, addressSegments) {
  if (refusal === null || typeof refusal !== "object") return refusal;
  if (refusal.status !== "AddressNotFound") return refusal;
  if (!Array.isArray(addressSegments)) return refusal;
  const message = typeof refusal.message === "string" ? refusal.message : "";
  const parts = message.match(/^(.*) in '([^']*)', (.*)$/);
  if (parts === null) return refusal;
  const [, target2, container, available] = parts;
  if (container !== "") return refusal;
  const subject = addressSegments.length > 0 ? "keys" : "keys";
  return {
    status: refusal.status,
    message: `${target2} in 'address', ${available.replace(/^keys\b/, subject)}`
  };
}
function entryOf() {
  return withAddon();
}
function carryRefusal(call, args, log2, address) {
  try {
    return call();
  } catch (refusal) {
    const spelled = address === void 0 ? listedSegments(args[0]) : address;
    fail(notFoundRendering(refusal, listedSegments(args[0])), log2, spelled);
  }
}
function commitFile(receiver, opId) {
  const entry = entryOf().commitFile;
  if (typeof entry !== "function") return void 0;
  const args = arguments.length >= 2 ? [encodeOpId(opId)] : [];
  return Reflect.apply(entry, receiver, args);
}
function listedSegments(arg) {
  if (arg === null || typeof arg !== "object" || !Array.isArray(arg.s)) return void 0;
  return arg.s;
}
function homeAddressKey(address) {
  if (!Array.isArray(address)) return `${typeof address}`;
  const parts = [];
  for (let i = 0; i < address.length; i += 1) {
    const segment = address[i];
    if (typeof segment === "string") {
      appendOwn2(parts, `s${segment.length}:${segment}`);
    } else {
      const digits = String(segment);
      appendOwn2(parts, `n${digits.length}:${digits}`);
    }
  }
  return parts.join("\0");
}

// node_modules/@auspicion/provident-storeroom-js-wasm/src/entry/delivery.mjs
function deliver(state, triggered, triggeringAddress, settlement) {
  const address = typeof triggeringAddress === "object" && triggeringAddress !== null ? triggeringAddress : [];
  const matched = [];
  const recipients = [];
  const invoked = [];
  for (let i = 0; i < triggered.length; i += 1) {
    const item = triggered[i];
    let seen = false;
    for (let m = 0; m < matched.length; m += 1) {
      if (matched[m] === item.handle) {
        seen = true;
        break;
      }
    }
    if (seen) continue;
    appendOwn2(matched, item.handle);
    const entry = state.registry.get(item.handle);
    appendOwn2(recipients, [
      item.handle,
      entry === void 0 || entry.off === true || entry.kind === "constraint" ? void 0 : entry.fn,
      item.address
    ]);
  }
  for (let r = 0; r < recipients.length; r += 1) {
    const pair = recipients[r];
    const listener = pair[1];
    if (typeof listener === "function") {
      const returned = externalCall2(state.receiver, () => listener(decodeSegments(address)));
      appendOwn2(invoked, { handle: pair[0], address: pair[2], returned });
    }
  }
  if (!settlement) return null;
  let thenable = false;
  for (let s = 0; s < invoked.length; s += 1) {
    const answered = invoked[s].returned;
    if (answered !== null && (typeof answered === "object" || typeof answered === "function") && typeof answered.then === "function") {
      thenable = true;
      break;
    }
  }
  if (!thenable) return syncSettle(invoked);
  return bodyFailures(invoked);
}
function syncSettle(invoked) {
  const settled = [];
  for (let i = 0; i < invoked.length; i += 1) {
    appendOwn2(settled, { status: "fulfilled", value: invoked[i].returned });
  }
  return { failures: BODY_FAILURES_EMPTY, settled, invoked };
}
async function bodyFailures(invoked) {
  const answered = [];
  for (let i = 0; i < invoked.length; i += 1) appendOwn2(answered, invoked[i].returned);
  const settled = await Promise.allSettled(answered);
  let failures = BODY_FAILURES_EMPTY;
  for (let i = 0; i < settled.length; i += 1) {
    if (settled[i].status !== "rejected") continue;
    const entry = invoked[i];
    if (failures === BODY_FAILURES_EMPTY) failures = {};
    const spelled = Array.isArray(entry.address) ? addressSpelling(entry.address) : "";
    Object.defineProperty(failures, entry.handle, {
      value: {
        status: "ListenerBodyRejected",
        message: `${spelled} was refused by a listener body that rejected, a fired listener body's rejection refuses the act that fired it`,
        address: entry.address
      },
      enumerable: true,
      writable: true,
      configurable: true
    });
  }
  return { failures, settled, invoked };
}

// node_modules/@auspicion/provident-storeroom-js-wasm/src/entry/constraints.mjs
var KERNEL_REFUSAL2 = /* @__PURE__ */ Symbol.for("provident-storeroom.kernel-refusal");
function isKernelBuiltRefusal(value) {
  return value !== null && typeof value === "object" && value[KERNEL_REFUSAL2] === true;
}
var BODY_THREW_STATUS = "ConstraintBodyThrew";
var CONSTRAINT_PASS_REFUSED = "ConstraintPassRefused";
var FILE_COMMIT_FAILED = "FileCommitFailed";
function saveRefused(refused) {
  if (refused === null || typeof refused !== "object") return null;
  const status = ownDataMember(refused, "status");
  return status === FILE_COMMIT_FAILED ? refused : null;
}
var INNER_REFUSAL = /* @__PURE__ */ Symbol.for("provident-storeroom.inner-refusal");
var PACKAGE_REFUSAL = /* @__PURE__ */ Symbol.for("provident-storeroom.package-refusal");
function packageRefusal(form) {
  Object.defineProperty(form, PACKAGE_REFUSAL, {
    value: true,
    writable: false,
    enumerable: false,
    configurable: true
  });
  return form;
}
function innerRefusalThrown(thrown) {
  if (thrown === null || typeof thrown !== "object") return null;
  if (thrown[PACKAGE_REFUSAL] !== true && isKernelBuiltRefusal(thrown) === false) return null;
  const status = ownDataMember(thrown, "status");
  const message = ownDataMember(thrown, "message");
  const log2 = ownDataMember(thrown, "log");
  if (typeof status !== "string" || status.length === 0) return null;
  if (typeof message !== "string" || message.length === 0) return null;
  if (Array.isArray(log2) === false) return null;
  return thrown;
}
function innerRefusalCarried(value) {
  if (value === null || typeof value !== "object") return null;
  const carried = value[INNER_REFUSAL];
  if (carried === null || typeof carried !== "object") return null;
  return carried;
}
function bodyThrowRefusal(carried, thrown, recorded) {
  const addon_ = withAddon();
  if (typeof addon_.errorMessage !== "function") return null;
  const subject = typeof carried.address === "string" ? carried.address : "";
  let generated = addon_.errorMessage(BODY_THREW_STATUS, subject);
  if (typeof generated !== "string" || generated.length === 0) return null;
  const inner = innerRefusalThrown(thrown);
  if (inner !== null) {
    const innerStatus = ownDataMember(inner, "status");
    const innerSaid = ownDataMember(inner, "message");
    generated = `${generated} \u2014 the value the constraint body threw does NOT cross as this refusal: it was ITSELF a refusal, ${JSON.stringify(innerStatus)} with the message ${boundedQuotation(innerSaid)}, and it crosses BESIDE this one under Symbol.for('provident-storeroom.inner-refusal') with its own log \u2014 the generated sentence above names the CODE for a body that threw and not the value the body threw`;
  } else {
    const where = recorded === true ? `the form the throwable took stands in the \`outcome\` entry of this refusal's \`log\`, which is where a throwable's own message crosses` : `no entry of this failure's \`log\` records the form the throwable took, so nothing of the value crosses: the list this refusal carries is the one the attempt that caught the throwable held, and a throwing RE-RUN appends no entry of it`;
    generated = `${generated} \u2014 the value the constraint body threw does NOT cross as this refusal: ${where}`;
  }
  const crossed = {
    status: BODY_THREW_STATUS,
    message: generated,
    log: refusalLog(carried.log),
    // **⟶ AND THE FOURTH MEMBER IS THE ADDRESS THE BODY WAS EVALUATED AT — `D-77`.** The mark carries the
    // segment list itself (`markBodyThrow`'s `segments` slot) as well as the `<SEGMENT>` spelling this
    // sentence was generated from, because the caller compares the member with the address IT wrote and a
    // spelling cannot be read back into one.
    address: refusalAddress(carried.segments)
  };
  packageRefusal(crossed);
  if (inner !== null) {
    Object.defineProperty(crossed, INNER_REFUSAL, {
      value: inner,
      writable: false,
      enumerable: false,
      configurable: true
    });
  }
  return crossed;
}
var RESTARTS = /* @__PURE__ */ new WeakMap();
var COMPENSATING2 = /* @__PURE__ */ Symbol.for("provident-storeroom.compensating-rollback");
var ASKING = /* @__PURE__ */ new WeakMap();
var THROWN_FORM = /* @__PURE__ */ new WeakMap();
var RESTART_LIMIT = 3;
var RESOLUTION_LOG_EMPTY = Object.freeze([]);
function drainRestartRequests(instance, report2) {
  const record = RESTARTS.get(instance);
  if (record === void 0) return report2;
  const window2 = currentWindow(instance);
  let rounds = 0;
  for (; ; ) {
    const request = record.pending;
    if (request === null) return report2;
    if (request.window !== window2) return report2;
    record.pending = null;
    consumeRaisedRaises(record, request.window);
    if (request.watched.length === 0) continue;
    rounds += 1;
    if (rounds > RESTART_LIMIT) {
      const asked = request.asked !== null && request.asked !== void 0 ? request.asked : null;
      const one = asked === null ? request.watched[0] : { entry: asked.entry, address: asked.address };
      const after = standingAt(instance, one.address);
      const undo = restoreReversal(instance, request.watched);
      return carryRestartRefusal(
        report2,
        reversalRefusal(one, after, null, request.reversalId, undo, null, true, asked !== null)
      );
    }
    try {
      judgeReversal(instance, request.watched, request.reversalId, INSTANCES.get(instance));
    } catch (refused) {
      record.pending = null;
      return carryRestartRefusal(report2, refused);
    }
  }
}
var RESTART_REFUSAL2 = /* @__PURE__ */ Symbol.for("provident-storeroom.restart-refusal");
function carryRestartRefusal(report2, refusal) {
  report2.outcome = "failed";
  const carried = refusal !== null && typeof refusal === "object" && Array.isArray(refusal.log) ? refusal.log : [];
  const log2 = { log: report2.log };
  for (let index = 0; index < carried.length; index += 1) {
    const entry = carried[index];
    append(log2, entry.kind, { pair: { id: entry.id }, op: { opId: entry.opId } }, entry.message, entry.state);
  }
  Object.defineProperty(report2, RESTART_REFUSAL2, {
    value: refusal,
    writable: false,
    enumerable: false,
    configurable: true
  });
  return report2;
}
installRestartConsumer(drainRestartRequests);
function consumeRaisedRaises(record, window2) {
  if (record === void 0) return;
  const standing = record.raises;
  const kept = [];
  for (let index = 0; index < standing.length; index += 1) {
    const raise = standing[index];
    if (raise.window !== window2) {
      appendOwn2(kept, raise);
      continue;
    }
    raise.judged = true;
    raise.decided = true;
    raise.entry = null;
  }
  record.raises = kept;
}
var STANDING_TIERS = ["file", "mem", "temp"];
function movedStanding(instance, watched) {
  const moved = [];
  for (let index = 0; index < watched.length; index += 1) {
    const one = watched[index];
    const after = standingAt(instance, one.address);
    if (sameStanding(one.before, after) === true) continue;
    appendOwn2(moved, {
      entry: one.entry,
      address: one.address,
      before: one.before,
      beforeTier: one.beforeTier,
      beforeTiers: one.beforeTiers,
      after
    });
  }
  return moved;
}
function judgeReversal(instance, watched, reversalId, state) {
  if (kernelFor(instance)[COMPENSATING2] === true) return void 0;
  if (watched.length === 0) {
    const record = RESTARTS.get(instance);
    if (record !== void 0) {
      const raise = record.lastRaise;
      if (raise !== null && raise !== void 0 && raise.moved === null && raise.decided === false) {
        raise.moved = movedStanding(instance, raise.watched);
        raise.opId = typeof reversalId === "string" ? reversalId : null;
        if (record.pending !== null && record.pending.reversalId === null) {
          record.pending.reversalId = raise.opId;
        }
      }
      return void 0;
    }
    carryRefusal(() => commitFile(state.receiver), [], [], []);
    return void 0;
  }
  const opened = openCommit(instance);
  const kernel = kernelFor(instance);
  const judgementLog = [];
  const held = [];
  const ran = [];
  const credited = [];
  const judgementName = { attempt: { id: "reversal-judgement" } };
  let judgedList = false;
  enterCommitFrame(kernel, judgementLog);
  try {
    const moved = movedStanding(instance, watched);
    const subject = [];
    for (let index = 0; index < moved.length; index += 1) {
      appendOwn2(subject, { entry: moved[index].entry, address: moved[index].address });
    }
    for (; ; ) {
      let repaired = false;
      for (let index = 0; index < subject.length; index += 1) {
        const one = subject[index];
        if (pairAppliesAt(instance, one.entry) === false) continue;
        const key = one.entry.id;
        let askedBefore = false;
        for (let seen = 0; seen < ran.length; seen += 1) {
          if (ran[seen] === key) {
            askedBefore = true;
            break;
          }
        }
        if (askedBefore === false) appendOwn2(ran, key);
        const after = standingAt(instance, one.address);
        let outcome;
        ASKING.set(instance, { entry: one.entry, address: one.address });
        try {
          outcome = reversalOutcome(instance, one.entry, one.address, after);
        } catch (thrown) {
          const undo = restoreReversal(instance, moved);
          throw reversalRefusal(one, after, null, reversalId, undo, thrown);
        } finally {
          ASKING.delete(instance);
        }
        if (outcome === true) continue;
        let repair = null;
        if (outcome !== null && typeof outcome === "object" && Object.hasOwn(outcome, "message")) {
          const offered = ownDataMember(outcome, "repair");
          if (typeof offered === "function") repair = offered;
        }
        let applied = false;
        for (let seen = 0; seen < credited.length; seen += 1) {
          if (credited[seen] === key) {
            applied = true;
            break;
          }
        }
        if (repair === null || askedBefore === true || applied === true) {
          const undo = restoreReversal(instance, moved);
          throw reversalRefusal(one, after, reversalSaid(outcome), reversalId, undo, null);
        }
        const repairContext = {
          address: one.address.slice(),
          tier: null,
          value: after,
          attempt: null,
          op: null,
          pending: []
        };
        const invocation = { bracketed: false };
        const attemptsBefore = kernel.attempts;
        appendOwn2(judgementLog, {
          kind: "repair-run",
          id: key,
          opId: null,
          message: `the repair ${key} was attempted`,
          state: null
        });
        const attemptEntry = judgementLog[judgementLog.length - 1];
        let result;
        try {
          result = repairInCommit2(instance, judgementName, () => repair(repairContext), invocation);
        } catch (body) {
          const failure = "the pair's repair threw, so the check does not pass";
          attemptEntry.message = `${failure}: the value it threw was ${throwableForm(body)}`;
          const undo = restoreReversal(instance, moved);
          throw reversalRefusal(one, after, failure, reversalId, undo, null);
        }
        const legs = repairLegs2(instance, kernel, invocation, attemptsBefore);
        for (let leg = 0; leg < legs.length; leg += 1) appendOwn2(held, legs[leg]);
        let landedOpId = null;
        for (let leg = 0; leg < legs.length; leg += 1) {
          const one_ = legs[leg];
          if (one_ === null || typeof one_ !== "object") continue;
          const legOp = ownDataMember(one_, "op");
          if (legOp === null || typeof legOp !== "object") continue;
          const legOpId = ownDataMember(legOp, "opId");
          if (typeof legOpId === "string" && legOpId.length > 0) landedOpId = legOpId;
        }
        if (landedOpId === null) {
          const failure = `the repair ${key} produced no op at ${addressSpelling2(one.address)}`;
          attemptEntry.message = failure;
          const undo = restoreReversal(instance, moved);
          throw reversalRefusal(one, after, `${failure}, so the check does not pass`, reversalId, undo, null);
        }
        attemptEntry.opId = landedOpId;
        attemptEntry.message = `the repair ${key} landed ${landedOpId}`;
        appendOwn2(credited, key);
        for (let leg = 0; leg < legs.length; leg += 1) {
          const one_ = legs[leg];
          if (one_ === null || typeof one_ !== "object") continue;
          const elements = ownDataMember(one_, "triggered");
          if (!Array.isArray(elements)) continue;
          const named = pairsTriggered(kernel, elements, []);
          for (let position = 0; position < named.length; position += 1) {
            const pair = kernel.pairs.get(named[position]);
            if (pair === void 0) continue;
            for (let element = 0; element < elements.length; element += 1) {
              const carried = elements[element];
              if (carried === null || typeof carried !== "object") continue;
              if (ownDataMember(carried, "handle") !== pair.id) continue;
              const address = ownDataMember(carried, "address");
              if (!Array.isArray(address)) continue;
              let stands = false;
              for (let seen = 0; seen < subject.length; seen += 1) {
                if (subject[seen].entry.id !== pair.id) continue;
                if (homeAddressKey(subject[seen].address) === homeAddressKey(address)) {
                  stands = true;
                  break;
                }
              }
              if (stands === true) continue;
              let row = null;
              for (const candidate of state.constraints.values()) {
                if (candidate.id !== pair.id) continue;
                let holds = false;
                for (let watched_ = 0; watched_ < candidate.addresses.length; watched_ += 1) {
                  if (homeAddressKey(candidate.addresses[watched_]) === homeAddressKey(address)) {
                    holds = true;
                    break;
                  }
                }
                if (row === null) row = candidate;
                if (holds === true) {
                  row = candidate;
                  break;
                }
              }
              if (row === null) continue;
              appendOwn2(subject, { entry: row, address });
            }
          }
        }
        repaired = true;
        break;
      }
      if (repaired === false) break;
    }
    carryRefusal(() => commitFile(state.receiver), [], judgementLog, []);
    const delivered = [];
    for (let leg = 0; leg < held.length; leg += 1) {
      const one_ = held[leg];
      if (one_ === null || typeof one_ !== "object") continue;
      const elements = ownDataMember(one_, "triggered");
      const owed = [];
      if (Array.isArray(elements)) {
        for (let element = 0; element < elements.length; element += 1) {
          const carried = elements[element];
          if (carried === null || typeof carried !== "object") continue;
          const handle2 = ownDataMember(carried, "handle");
          if (handle2 === void 0) continue;
          let seen = false;
          for (let matched = 0; matched < delivered.length; matched += 1) {
            if (delivered[matched] === handle2) {
              seen = true;
              break;
            }
          }
          if (seen === true) continue;
          appendOwn2(delivered, handle2);
          appendOwn2(owed, carried);
        }
      }
      const legOp = ownDataMember(one_, "op");
      const triggeringAddress = legOp === null || typeof legOp !== "object" ? void 0 : ownDataMember(legOp, "address");
      deliver(state, owed, triggeringAddress);
    }
    judgedList = true;
    return judgementLog;
  } finally {
    if (judgedList === true) Object.freeze(judgementLog);
    leaveCommitFrame(kernel);
    closeCommit(instance, opened);
  }
}
function restoreReversal(instance, moved) {
  const addon_ = withAddon();
  let refused = null;
  let cacheless = false;
  const mark = windowMark(instance);
  if (mark === void 0) {
    cacheless = true;
  } else {
    try {
      Reflect.apply(addon_.restoreMark, instance, [mark]);
    } catch (why) {
      refused = why;
    }
  }
  const unsaved = saveRefused(refused);
  const stateRestored = cacheless === false && (refused === null || unsaved !== null);
  let restored = 0;
  const failed = [];
  const wholeCommit = [];
  const measured = [];
  for (let index = 0; index < moved.length; index += 1) {
    const one = moved[index];
    const key = homeAddressKey(one.address);
    if (hasOwnSpelling(measured, key) === true) continue;
    appendOwn2(measured, key);
    const verdict = standingVerdict(instance, one);
    if (stateRestored) {
      restored += 1;
      if (verdict.exact !== true) {
        appendOwn2(wholeCommit, {
          address: one.address,
          before: one.before,
          beforeTier: one.beforeTier,
          beforeTiers: one.beforeTiers,
          standing: verdict.value,
          tiers: verdict.tiers
        });
      }
      continue;
    }
    if (verdict.exact === true) {
      restored += 1;
      continue;
    }
    appendOwn2(failed, {
      address: one.address,
      before: one.before,
      beforeTier: one.beforeTier,
      beforeTiers: one.beforeTiers,
      standing: verdict.value,
      tiers: verdict.tiers
    });
  }
  return { restored, total: measured.length, failed, wholeCommit, refused, unsaved, cacheless };
}
function hasOwnSpelling(spellings, spelling) {
  for (let index = 0; index < spellings.length; index += 1) {
    if (spellings[index] === spelling) return true;
  }
  return false;
}
function standingVerdict(instance, one) {
  const value = standingAt(instance, one.address);
  const tiers = [];
  for (let index = 0; index < STANDING_TIERS.length; index += 1) {
    const tier = STANDING_TIERS[index];
    const stood = standingAtTier(instance, one.address, tier);
    if (stood.stood === true) appendOwn2(tiers, { tier, value: stood.value });
  }
  if (one.beforeTiers.length === 0) {
    return { exact: value === void 0 && tiers.length === 0, value, tiers };
  }
  if (sameStanding(value, one.before) === false) return { exact: false, value, tiers };
  if (tiers.length !== one.beforeTiers.length) return { exact: false, value, tiers };
  for (let index = 0; index < tiers.length; index += 1) {
    if (tiers[index].tier !== one.beforeTiers[index].tier) return { exact: false, value, tiers };
    if (sameStanding(tiers[index].value, one.beforeTiers[index].value) === false) {
      return { exact: false, value, tiers };
    }
  }
  return { exact: true, value, tiers };
}
function undoSpelling(undo) {
  let refusal = "";
  if (undo.cacheless === true) {
    refusal = "the commit window this reversal ran in carries NO CACHED JOURNAL MARK, so the store was NOT asked to restore it and holds the state the reversal left; ";
  } else if (undo.unsaved !== null && undo.unsaved !== void 0) {
    const carried = typeof undo.unsaved === "object";
    const status = carried === true ? ownDataMember(undo.unsaved, "status") : void 0;
    const said = carried === true ? ownDataMember(undo.unsaved, "message") : void 0;
    refusal = `the store restored its own state to the journal mark IN MEMORY and its FILE WAS NOT UPDATED (${JSON.stringify(typeof status === "string" ? status : "a refusal")}: ${typeof said === "string" ? said : ""}) \u2014 the bytes at the store's file path still describe the state that stood before the reversal; `;
  } else if (undo.refused !== null && undo.refused !== void 0) {
    const carried = typeof undo.refused === "object";
    const status = carried === true ? ownDataMember(undo.refused, "status") : void 0;
    const said = carried === true ? ownDataMember(undo.refused, "message") : void 0;
    refusal = `the store REFUSED the journal mark (${JSON.stringify(typeof status === "string" ? status : "a refusal")}: ${typeof said === "string" ? said : ""}) and holds the state it held; `;
  }
  if (undo.failed.length === 0 && undo.wholeCommit.length === 0) {
    return `${refusal}the reversal was UNDONE: every address it moved stands again exactly as it stood before the reversal \u2014 the same value at the same tier, or absent where it was absent (the baseline this verdict measured is the pre-reversal standing, which is the state the LAST VALIDATED MARK holds: the position the commit cached at its opening, moved forward by every constraint sweep that has passed since)`;
  }
  if (undo.failed.length === 0) {
    let named2 = "";
    for (let index = 0; index < undo.wholeCommit.length; index += 1) {
      const one = undo.wholeCommit[index];
      named2 += index === 0 ? "" : "; ";
      named2 += `${addressSpelling2(one.address)} stands ${standingDescription(one.standing, one.tiers)} where it stood ${capturedDescription(one)} immediately before the reversal`;
    }
    const movedCount = undo.total === 1 ? "address" : "addresses";
    const stands = undo.restored === 1 ? "stands" : "stand";
    return `${refusal}the store was restored to the LAST VALIDATED MARK its commit holds (the position its opening cached, moved forward by every constraint sweep that has passed since), so the reversal was UNDONE \u2014 as a WHOLE-COMMIT UNDO (the baseline this verdict measured is the pre-reversal standing): all ${undo.total} ${movedCount} it moved ${stands} where that mark leaves them, and the difference from the pre-reversal standing is the commit's own work since that validation, undone with it \u2014 ${named2}`;
  }
  let named = "";
  for (let index = 0; index < undo.failed.length; index += 1) {
    const one = undo.failed[index];
    named += index === 0 ? "" : "; ";
    named += `${addressSpelling2(one.address)} could not be restored and stands ${standingDescription(one.standing, one.tiers)} where it stood ${capturedDescription(one)} before the reversal`;
  }
  const moved = undo.total === 1 ? "address" : "addresses";
  const still = undo.restored === 1 ? "stands" : "stand";
  return `${refusal}the reversal was NOT undone at every address it moved (${undo.restored} of the ${undo.total} ${moved} it moved ${still} again): ${named}`;
}
function standingDescription(value, tiers) {
  if (tiers.length === 0) {
    return value === void 0 ? "at no value and no tier (absent)" : `at the value ${standingSpelling(value)} and at no tier this act can name`;
  }
  let spelled = "at ";
  for (let index = 0; index < tiers.length; index += 1) {
    spelled += index === 0 ? "" : " and ";
    spelled += `tier \`${tiers[index].tier}\` holding ${standingSpelling(tiers[index].value)}`;
  }
  return spelled;
}
function capturedDescription(one) {
  const tiers = one.beforeTiers;
  if (tiers.length === 0) return "at no value and no tier (absent)";
  let spelled = "at ";
  for (let index = 0; index < tiers.length; index += 1) {
    spelled += index === 0 ? "" : " and ";
    spelled += `tier \`${tiers[index].tier}\` holding ${standingSpelling(tiers[index].value)}`;
  }
  if (tiers.length > 1) {
    spelled += ` (the cross-tier read answered tier \`${one.beforeTier}\`)`;
  }
  return spelled;
}
function standingAt(instance, address) {
  try {
    return instance.read(address);
  } catch (refused) {
    return void 0;
  }
}
function standingAtTier(instance, address, tier) {
  try {
    return { stood: true, value: instance.read(address, tier) };
  } catch (refused) {
    return { stood: false, value: void 0 };
  }
}
function sameStanding(left, right) {
  if (Object.is(left, right) === true) return true;
  if (left === null || right === null) return false;
  if (typeof left !== "object" || typeof right !== "object") return false;
  const leftIsArray = Array.isArray(left);
  if (leftIsArray !== Array.isArray(right)) return false;
  if (leftIsArray === true) {
    if (left.length !== right.length) return false;
    for (let index = 0; index < left.length; index += 1) {
      if (sameStanding(left[index], right[index]) === false) return false;
    }
    return true;
  }
  const keys = Object.keys(left);
  if (keys.length !== Object.keys(right).length) return false;
  for (let index = 0; index < keys.length; index += 1) {
    const key = keys[index];
    if (Object.hasOwn(right, key) === false) return false;
    if (sameStanding(ownDataMember(left, key), ownDataMember(right, key)) === false) return false;
  }
  return true;
}
function ownDataMember(value, name) {
  const descriptor = Object.getOwnPropertyDescriptor(value, name);
  if (descriptor === void 0 || !Object.hasOwn(descriptor, "value")) return void 0;
  return descriptor.value;
}
function reversalOutcome(instance, entry, address, value) {
  const context = {
    address: address.slice(),
    tier: null,
    value,
    attempt: null,
    op: null
  };
  try {
    return externalCall(instance, () => entry.fn(context));
  } catch (body) {
    const carried = /* @__PURE__ */ Object.create(null);
    carried.address = addressSpelling2(address);
    carried.segments = refusalAddress(address);
    carried.log = [];
    const form = throwableForm(body);
    const converted = bodyThrowRefusal(carried, body, false);
    if (converted !== null && typeof converted === "object") THROWN_FORM.set(converted, form);
    throw converted === null ? body : converted;
  }
}
function reversalSaid(outcome) {
  if (outcome === null || typeof outcome !== "object") return null;
  const said = ownDataMember(outcome, "message");
  return typeof said === "string" && said.length > 0 ? said : null;
}
function reversalRefusal(one, after, said, reversalId, undo, thrown, unsettled = false, spentAtAsked = true) {
  const addon_ = withAddon();
  const subject = addressSpelling2(one.address);
  const status = thrown === null ? CONSTRAINT_PASS_REFUSED : BODY_THREW_STATUS;
  let message = "";
  if (typeof addon_.errorMessage === "function") {
    const generated = addon_.errorMessage(status, subject, "constraints");
    if (typeof generated === "string" && generated.length > 0) message = generated;
  }
  if (message === "") {
    message = thrown === null ? "the reversal was refused by a constraint pass, the state it would leave is not one the registered constraints admit" : "the reversal was refused by a constraint body that threw, the state it would leave could not be judged";
  }
  if (unsettled === true) {
    message = `${message} \u2014 this refusal is a RESTART BUDGET EXHAUSTION and NOT a constraint pair refusing a state: no pair refused the state the check was asking it for, a pair body acted inside the check at every restart, the budget of ${RESTART_LIMIT} restarts is spent and the check could not settle`;
  }
  const inner = thrown === null ? null : innerRefusalCarried(thrown);
  if (inner !== null) {
    const innerStatus = ownDataMember(inner, "status");
    const innerSaid = ownDataMember(inner, "message");
    message = `${message} \u2014 the value the constraint body threw does NOT cross as this refusal: it was ITSELF a refusal, ${JSON.stringify(innerStatus)} with the message ${boundedQuotation(innerSaid)}, and it crosses BESIDE this one under Symbol.for('provident-storeroom.inner-refusal') with its own log`;
  }
  let spelled;
  if (unsettled === true) {
    spelled = spentAtAsked === true ? `the constraint ${one.entry.id} could not be asked a state that would settle at ${addressSpelling2(one.address)}: the value there is ${standingSpelling(after)} \u2014 this pair was being asked when the restart budget ran out, it did not refuse anything, a pair body acted inside the check at every restart, the check was restarted ${RESTART_LIMIT} times and the budget is spent, so the check does not pass \u2014 ${undoSpelling(undo)}` : `no pair was being asked when the restart budget ran out at ${addressSpelling2(one.address)}: the value there is ${standingSpelling(after)} \u2014 a pair body acted inside the check without an ask in flight, the check was restarted ${RESTART_LIMIT} times and the budget is spent, so the check does not pass \u2014 ${undoSpelling(undo)}`;
  } else if (thrown === null) {
    spelled = `the constraint ${one.entry.id} refused the state the reversal left at ${addressSpelling2(one.address)}: the value there is ${standingSpelling(after)}` + (said === null ? "" : ` \u2014 ${said}`) + ` \u2014 ${undoSpelling(undo)}`;
  } else {
    const took = THROWN_FORM.get(thrown);
    const form = typeof took === "string" ? took : throwableForm(thrown);
    spelled = boundedEntryMessage(
      `the constraint ${one.entry.id} THREW at the judgement of the state the reversal left at ${addressSpelling2(one.address)}: the value there is ${standingSpelling(after)} \u2014 the value it threw was `,
      form,
      ` \u2014 ${undoSpelling(undo)}`
    );
  }
  const entry = {
    // **⟶ AND THE `seq` IS GONE FROM THIS ENTRY TOO, 2026-10-28 — `D-65`: THE ARRAY INDEX IS THE POSITION.**
    // `RCA-8(g)` ANNOTATE-BESIDE: the 2026-10-28 clause below stands as the reading of its own date and is read
    // THROUGH this one; **it is RETIRED in its conclusion, not contradicted in its ground.** Its ground was
    // RIGHT — the two copies of this entry disagreed while the member existed, and the declaration is not
    // weakened to match an entry — **and the ruling removes the member that could disagree**: `seq`'s declared
    // domain was *"the append ordinal, strictly increasing from `1` in array order"*, and **that ordinal IS the
    // index**, so `1` here was the index of the only element of a one-entry list and never a second fact
    // (`strata/decisions.md` · `D-65`, the architect: *"Drop it"*). **ONE ENTRY, FIVE MEMBERS, NO `seq`**: the
    // position is this list's index and there is no copy of it to disagree with the journal's ordinal. No other
    // member, no second entry and no sentence moves.
    kind: "constraint-check",
    id: one.entry.id,
    // **⟶ AND THE ENTRY SAYS WHAT THE ACT DID, 2026-10-26 (`DEF-W`'s `(a)`) and 2026-10-27 (`D-41` item `2`)** —
    // the refusal's own record, beside the state it refused, so a consumer that catches it knows whether the
    // store stands again where the reversal found it (and is told plainly, and by address, where it does not).
    // ONE ENTRY, FIVE MEMBERS: the sentence is this entry's, and no second log entry and no sixth member is
    // minted.
    message: spelled,
    // **THE STORE'S OWN ECHO OF THE ID THE REVERSAL NAMED, OR `null`** — the entry's fifth member is always
    // present and of the kernel's own domain (`kernel-surface.md §2.5` item 1: a `string | null`), never absent.
    opId: typeof reversalId === "string" ? reversalId : null,
    state: null
  };
  const log2 = [];
  appendOwn2(log2, entry);
  const crossed = packageRefusal({ status, message, log: refusalLog(log2), address: refusalAddress(one.address) });
  if (inner !== null) {
    Object.defineProperty(crossed, INNER_REFUSAL, {
      value: inner,
      writable: false,
      enumerable: false,
      configurable: true
    });
  }
  return crossed;
}
function addressSpelling2(address) {
  let spelled = "";
  for (let position = 0; position < address.length; position += 1) {
    spelled += position === 0 ? `${String(address[position])}` : `/${String(address[position])}`;
  }
  return spelled;
}
function standingSpelling(value) {
  if (value === void 0) return "no value (the reversal left nothing at that address)";
  try {
    const spelled = JSON.stringify(value);
    return typeof spelled === "string" ? spelled : "a value this judgement cannot spell";
  } catch {
    return "a value this judgement cannot spell";
  }
}

// node_modules/@auspicion/provident-storeroom-js-wasm/index.mjs
installKernelResolver(() => constraint_kernel_exports);
installClassInstrument((value) => {
  try {
    structuredClone(value);
    return false;
  } catch {
    return true;
  }
}, () => false);

// src/shared/theme.ts
function memberKey() {
  const probe = { prefersDark: false };
  return Object.keys(probe)[0];
}
function strictReading(prefersDark) {
  if (prefersDark === true) return true;
  if (prefersDark === false) return false;
  return null;
}
function envReading(env) {
  if (env === null || typeof env !== "object") {
    return { prefersDark: false, source: "degraded-env" };
  }
  try {
    const descriptor = Object.getOwnPropertyDescriptor(env, memberKey());
    if (descriptor === void 0) {
      return { prefersDark: false, source: "degraded-env" };
    }
    const accessor = descriptor.get;
    const read = accessor === void 0 ? descriptor.value : accessor.call(env);
    const reading = strictReading(read);
    if (reading === null) {
      return { prefersDark: false, source: "degraded-env" };
    }
    return { prefersDark: reading, source: "env" };
  } catch {
    return { prefersDark: false, source: "degraded-env" };
  }
}
function resolveTheme(setting, env) {
  const carried = typeof setting === "string" && setting !== "" ? setting : null;
  const reading = envReading(env);
  return { setting: carried, prefersDark: reading.prefersDark, source: reading.source };
}
function applyThemeDeclaration(attributeName, resolved) {
  const name = typeof attributeName === "string" && attributeName !== "" ? attributeName : null;
  if (typeof resolved === "string" && resolved !== "") {
    return { name, value: resolved, removal: false };
  }
  return { name, value: "", removal: true };
}

// src/shared/commit-carrier.ts
var carrierCheck = (value) => {
  if (value === null || typeof value !== "object" || Array.isArray(value)) return false;
  try {
    if (!Object.hasOwn(value, "pending")) return false;
    const pending = value.pending;
    return pending !== void 0 && Array.isArray(pending);
  } catch {
    return false;
  }
};

// src/main/view-record/index.ts
var VIEW_PANES_ADDRESS = ["panes"];
var VIEW_PANES_MUST_STAND_ID = "panes-must-stand";
var VIEW_ZONES_ADDRESS = ["zones"];
var VIEW_THEME_ADDRESS = ["theme"];
var VIEW_THEME_MUST_STAND_ID = "theme-must-stand";
var VIEW_ZONES_MUST_STAND_ID = "zones-must-stand";
var VIEW_DRAG_ADDRESS = ["drag"];
var THEME_STALE_MESSAGE = "the appearance record carries a declaration the mechanism would not produce for the setting and the attribute it carries, so the record and its own resolution contradict each other";
var PANES_TIER = "file";
var ZONES_TIER = "mem";
var THEME_TIER = "file";
var DRAG_TIER = "temp";
var repairAnswer = (receipt) => ({
  ok: true,
  op: plain(receipt) ? receipt["op"] : null
});
var viewCarrierCheck = carrierCheck;
var writeWholeValue = (getStore, carrierCheck2 = viewCarrierCheck) => (context, address, tier, whole) => {
  const route = plain(context) ? context["write"] : void 0;
  if (typeof route === "function") {
    const routeWrite = route;
    return repairAnswer(routeWrite(address, tier, whole));
  }
  const store = getStore();
  if (store === null) {
    return { ok: false, message: "the view record does not stand, and this repair reached no write route" };
  }
  if (!carrierCheck2(context)) {
    return { ok: false, message: "the family does not stand, and this repair was handed no commit to create it in" };
  }
  return repairAnswer(writeJoinedAt(store, context, address, tier, whole));
};
var writeJoinedAt = (store, commit2, address, tier, value) => store.write(address, tier, value, commit2);
var plain = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
var finiteNumber = (value) => typeof value === "number" && Number.isFinite(value);
var isBoundary = (value) => {
  if (typeof value === "string" || typeof value === "boolean") return true;
  if (typeof value === "number") return Number.isFinite(value);
  if (Array.isArray(value)) return value.every(isBoundary);
  if (plain(value)) return Object.values(value).every(isBoundary);
  return false;
};
var paneOf = (id, held, zoneIds) => {
  if (!plain(held)) return null;
  const width = held["width"];
  const height = held["height"];
  if (!finiteNumber(width) || width < 0) return null;
  if (!finiteNumber(height) || height < 0) return null;
  const pane = { id, width, height };
  if (Object.hasOwn(held, "bounds")) {
    const bounds = held["bounds"];
    if (!plain(bounds)) return null;
    const min = bounds["min"];
    const max = bounds["max"];
    if (!finiteNumber(min) || !finiteNumber(max) || min > max) return null;
    pane.bounds = { min, max };
  }
  if (Object.hasOwn(held, "zone")) {
    const zone = held["zone"];
    if (typeof zone !== "string" || !zoneIds.includes(zone)) return null;
    pane.zone = zone;
  }
  if (Object.hasOwn(held, "index")) {
    const index = held["index"];
    if (typeof index !== "number" || !Number.isInteger(index) || index < 0) return null;
    pane.index = index;
  }
  if (Object.hasOwn(held, "collapsed")) {
    const collapsed = held["collapsed"];
    if (typeof collapsed !== "boolean") return null;
    pane.collapsed = collapsed;
  }
  if (Object.hasOwn(held, "status")) {
    const status = held["status"];
    if (typeof status !== "string" || !PANE_STATUS_WORDS.includes(status)) return null;
    pane.status = status;
  }
  if (Object.hasOwn(held, "updatedAt")) {
    const updatedAt = held["updatedAt"];
    if (typeof updatedAt !== "string") return null;
    pane.updatedAt = updatedAt;
  }
  return pane;
};
var zoneOf = (id, held) => {
  if (!plain(held)) return null;
  const zone = { id };
  if (Object.hasOwn(held, "slot")) {
    const slot = held["slot"];
    if (!isBoundary(slot)) return null;
    zone.slot = slot;
  }
  if (Object.hasOwn(held, "distance")) {
    const distance = held["distance"];
    if (!finiteNumber(distance)) return null;
    zone.distance = distance;
  }
  if (Object.hasOwn(held, "size")) {
    const size = held["size"];
    if (!finiteNumber(size) || size < 0) return null;
    zone.size = size;
  }
  if (Object.hasOwn(held, "display")) {
    const display = held["display"];
    if (typeof display !== "string") return null;
    zone.display = display;
  }
  if (Object.hasOwn(held, "collapsed")) {
    const collapsed = held["collapsed"];
    if (typeof collapsed !== "boolean") return null;
    zone.collapsed = collapsed;
  }
  return zone;
};
var carriedThemePair = (held) => ({
  token: typeof held["token"] === "string" && held["token"] !== "" ? held["token"] : null,
  attribute: typeof held["attribute"] === "string" && held["attribute"] !== "" ? held["attribute"] : null
});
var derivedTheme = (held) => {
  const pair = carriedThemePair(held);
  const resolution = resolveTheme(pair.token, void 0);
  const declaration = applyThemeDeclaration(pair.attribute, resolution.setting);
  return {
    token: resolution.setting,
    attribute: pair.attribute,
    declaration: { name: declaration.name, value: declaration.value, removal: declaration.removal }
  };
};
var composeTheme = (record) => {
  const whole = {};
  if (record.token !== null) whole["token"] = record.token;
  if (record.attribute !== null) whole["attribute"] = record.attribute;
  const declaration = {};
  if (record.declaration.name !== null) declaration["name"] = record.declaration.name;
  declaration["value"] = record.declaration.value;
  declaration["removal"] = record.declaration.removal;
  whole["declaration"] = declaration;
  return whole;
};
var sameThemeValue = (left, right) => {
  if (left === right) return true;
  if (left === null || right === null) return false;
  if (typeof left !== "object" || typeof right !== "object") return false;
  if (Array.isArray(left) || Array.isArray(right)) {
    if (!Array.isArray(left) || !Array.isArray(right)) return false;
    if (left.length !== right.length) return false;
    return left.every((entry, index) => sameThemeValue(entry, right[index]));
  }
  const leftRecord = left;
  const rightRecord = right;
  const leftKeys = Object.keys(leftRecord);
  if (leftKeys.length !== Object.keys(rightRecord).length) return false;
  return leftKeys.every((key) => Object.hasOwn(rightRecord, key) && sameThemeValue(leftRecord[key], rightRecord[key]));
};
var writeInstant = (context) => plain(context) && context["tier"] !== null && context["tier"] !== void 0;
var nodeOf = (context, root) => {
  const at = plain(context) ? context["address"] : void 0;
  if (!Array.isArray(at) || at.length < root.length) return null;
  for (let index = 0; index < root.length; index += 1) if (at[index] !== root[index]) return null;
  return at.slice(root.length);
};
var boundsAdmit = (value) => {
  if (!plain(value)) return false;
  const min = value["min"];
  const max = value["max"];
  return finiteNumber(min) && finiteNumber(max) && min <= max;
};
var paneNodeAdmits = (node, value, paneIds, zoneIds) => {
  const id = node[0];
  if (typeof id !== "string" || id.length === 0) return false;
  if (!paneIds.includes(id)) return false;
  if (node.length === 1) return paneOf(id, value, zoneIds) !== null;
  const member = node[1];
  if (node.length === 2) {
    if (member === "width" || member === "height") return finiteNumber(value) && value >= 0;
    if (member === "bounds") return boundsAdmit(value);
    if (member === "zone") return typeof value === "string" && zoneIds.includes(value);
    if (member === "index") return typeof value === "number" && Number.isInteger(value) && value >= 0;
    if (member === "collapsed") return typeof value === "boolean";
    if (member === "status") return typeof value === "string" && PANE_STATUS_WORDS.includes(value);
    if (member === "updatedAt") return typeof value === "string";
    return false;
  }
  return member === "bounds" && (node[2] === "min" || node[2] === "max") && finiteNumber(value);
};
var panesAdmitAt = (node, value, paneIds, zoneIds) => {
  if (node.length > 0) return paneNodeAdmits(node, value, paneIds, zoneIds);
  if (!plain(value)) return false;
  for (const id of Object.keys(value)) if (!paneNodeAdmits([id], value[id], paneIds, zoneIds)) return false;
  return true;
};
var zoneNodeAdmits = (node, value, zoneIds) => {
  const id = node[0];
  if (typeof id !== "string" || id.length === 0) return false;
  if (!zoneIds.includes(id)) return false;
  if (node.length === 1) return zoneOf(id, value) !== null;
  const member = node[1];
  if (node.length === 2) return zoneMemberAdmits(member, value);
  return member === "slot" && isBoundary(value);
};
var zoneMemberAdmits = (member, value) => {
  if (member === "slot") return isBoundary(value);
  if (member === "distance") return finiteNumber(value);
  if (member === "size") return finiteNumber(value) && value >= 0;
  if (member === "display") return typeof value === "string";
  return member === "collapsed" && typeof value === "boolean";
};
var zonesAdmitAt = (node, value, zoneIds) => {
  if (node.length > 0) return zoneNodeAdmits(node, value, zoneIds);
  if (!plain(value)) return false;
  for (const id of Object.keys(value)) if (!zoneNodeAdmits([id], value[id], zoneIds)) return false;
  return true;
};
var PANE_UNUSABLE_MESSAGE = "the pane geometry carries a member that is no geometry \u2014 no finite non-negative width or height, or a bounds pair of two finite numbers whose min does not exceed its max, or a zone the pane names that this record does not declare, or an index that is not a non-negative integer, or a collapsed that is not a boolean, or a status outside busy/waiting/done, or an updatedAt that is not a string, or a pane id this record does not declare";
var ZONE_UNUSABLE_MESSAGE = "the zone family holds a member that is no record, or a zone carrying a size that is not finite and non-negative, a distance that is not finite, a display that is not a string, a collapsed that is not a boolean, or a slot the crossing refuses, or a zone id this record does not declare";
var ZONE_UNSTATED_SIZE_MESSAGE = "the zone family leaves a declared zone stating no finite non-negative size, so the zones are written their declared default fixed dimension";
var panesMustStand = (getStore, paneIds = () => DECLARED_PANE_IDS, zoneIds = () => DECLARED_ZONE_IDS, carrierCheck2, paneZoneOf, _zoneSizeOf, paneSizeOf, paneOrderOf) => (context) => {
  const held = plain(context) ? context["value"] : void 0;
  const node = nodeOf(context, VIEW_PANES_ADDRESS);
  if ((node === null || node.length === 0) && !plain(held)) {
    return {
      message: "the pane geometry does not stand",
      repair: repairPanes(getStore, paneIds, carrierCheck2, paneZoneOf, paneSizeOf, paneOrderOf)
    };
  }
  if (node === null || panesAdmitAt(node, held, paneIds(), zoneIds())) return true;
  if (!writeInstant(context)) return true;
  return { message: PANE_UNUSABLE_MESSAGE };
};
var repairPanes = (getStore, paneIds, carrierCheck2, paneZoneOf, paneSizeOf, paneOrderOf) => (context) => writeWholeValue(getStore, carrierCheck2)(context, VIEW_PANES_ADDRESS, PANES_TIER, viewPanesPlaceholder(paneIds(), paneZoneOf, paneSizeOf, paneOrderOf));
var zonesMustStand = (getStore, _paneIds = () => DECLARED_PANE_IDS, zoneIds = () => DECLARED_ZONE_IDS, carrierCheck2, _paneZoneOf, zoneSizeOf) => (context) => {
  const held = plain(context) ? context["value"] : void 0;
  const node = nodeOf(context, VIEW_ZONES_ADDRESS);
  if ((node === null || node.length === 0) && !plain(held)) {
    return {
      message: "the zone family does not stand",
      repair: repairZones(getStore, zoneIds, carrierCheck2, zoneSizeOf)
    };
  }
  if (node === null) return true;
  if (node.length > 0) {
    if (zonesAdmitAt(node, held, zoneIds())) return true;
    if (!writeInstant(context)) return true;
    return { message: ZONE_UNUSABLE_MESSAGE };
  }
  if (!zonesAdmitAt(node, held, zoneIds())) {
    if (!writeInstant(context)) return true;
    return { message: ZONE_UNUSABLE_MESSAGE };
  }
  if (zoneFamilyStatesSizes(held, zoneIds())) return true;
  return { message: ZONE_UNSTATED_SIZE_MESSAGE, repair: repairZones(getStore, zoneIds, carrierCheck2, zoneSizeOf) };
};
var repairZones = (getStore, zoneIds, carrierCheck2, zoneSizeOf) => (context) => {
  const held = plain(context) ? context["value"] : void 0;
  return writeWholeValue(getStore, carrierCheck2)(context, VIEW_ZONES_ADDRESS, ZONES_TIER, repairedZones(held, zoneIds(), zoneSizeOf));
};
var repairedZones = (held, zoneIds, zoneSizeOf) => {
  const placeholder = viewZonesPlaceholder(zoneIds, zoneSizeOf);
  const family = {};
  for (const id of zoneIds) {
    const standing = plain(held) ? held[id] : void 0;
    if (plain(standing) && zoneStatesSize(standing)) family[id] = { ...standing };
    else family[id] = placeholder[id];
  }
  return family;
};
var zoneFamilyStatesSizes = (family, zoneIds) => {
  if (!plain(family)) return false;
  for (const id of zoneIds) if (!zoneStatesSize(family[id])) return false;
  return true;
};
var zoneStatesSize = (record) => {
  if (!plain(record)) return false;
  if (!Object.hasOwn(record, "size")) return false;
  const size = record["size"];
  return finiteNumber(size) && size >= 0;
};
var themeMustStand = (getStore, _paneIds, _zoneIds, carrierCheck2) => (context) => {
  const held = plain(context) ? context["value"] : void 0;
  if (!plain(held)) {
    return { message: "the appearance record does not stand", repair: repairTheme(getStore, carrierCheck2) };
  }
  if (sameThemeValue(composeTheme(derivedTheme(held)), held)) return true;
  return { message: THEME_STALE_MESSAGE, repair: repairTheme(getStore, carrierCheck2) };
};
var repairTheme = (getStore, carrierCheck2) => (context) => {
  const held = plain(context) ? context["value"] : void 0;
  const whole = composeTheme(derivedTheme(plain(held) ? held : {}));
  return writeWholeValue(getStore, carrierCheck2)(context, VIEW_THEME_ADDRESS, THEME_TIER, whole);
};
function viewFamily(spec) {
  const root = { address: spec.address, tier: spec.tier };
  if (spec.tag !== "paired") {
    return { root, declaration: () => null };
  }
  const paired = spec;
  return {
    root,
    declaration(getStore, paneIds = () => DECLARED_PANE_IDS, zoneIds = () => DECLARED_ZONE_IDS, carrierCheck2, paneZoneOf, zoneSizeOf, paneSizeOf, paneOrderOf) {
      return { address: paired.address, id: paired.id, constraint: paired.body(getStore, paneIds, zoneIds, carrierCheck2, paneZoneOf, zoneSizeOf, paneSizeOf, paneOrderOf) };
    }
  };
}
var VIEW_FAMILIES = [
  viewFamily({
    tag: "paired",
    address: VIEW_PANES_ADDRESS,
    tier: PANES_TIER,
    id: VIEW_PANES_MUST_STAND_ID,
    body: panesMustStand
  }),
  viewFamily({
    tag: "paired",
    address: VIEW_ZONES_ADDRESS,
    tier: ZONES_TIER,
    id: VIEW_ZONES_MUST_STAND_ID,
    body: zonesMustStand
  }),
  viewFamily({
    tag: "paired",
    address: VIEW_THEME_ADDRESS,
    tier: THEME_TIER,
    id: VIEW_THEME_MUST_STAND_ID,
    body: themeMustStand
  }),
  viewFamily({ tag: "unpaired", address: VIEW_DRAG_ADDRESS, tier: DRAG_TIER })
];

// src/shared/style-door.ts
var STYLE_TEXT_LIMIT = 256 * 1024;

// src/shared/dialogue-door.ts
var DIALOGUE_TEXT_LIMIT = 1024 * 1024;

// src/main/modules/services.ts
var SERVICE_BODY_LIMIT = 1024 * 1024;

// src/shared/astral-contracts.ts
var ASTRAL_PUBLIC_COOKIES = Object.freeze([
  {
    name: "provident_guest_session",
    origin: "public",
    httpOnly: true,
    sameSite: "Lax",
    secure: "under TLS",
    path: "/",
    domain: null,
    maxAge: "floor(guest.sessionTtlMs/1000)"
  },
  {
    name: "provident_public_viewer_session",
    origin: "public",
    httpOnly: true,
    sameSite: "Lax",
    secure: "under TLS",
    path: "/",
    domain: null,
    maxAge: "floor(viewer.sessionTtlMs/1000)"
  }
]);
var ASTRAL_SCOPED_SERVICE_SCOPES = Object.freeze(["astral:push"]);
var ASTRAL_PROFILE_ENTRIES = Object.freeze([
  "content/",
  "content/units/",
  "content/assets/",
  "content/presentation/",
  "content/quarantine/",
  "module-artifacts/bundles/",
  "module-artifacts/bundles/<appNamespace>/<bundleId>/",
  "module-artifacts/quarantine/",
  "provident-bundle-trust.json"
]);
var ASTRAL_LIMITS = Object.freeze({
  public: Object.freeze({
    maxRequestBytes: 1048576,
    maxResponseBytes: 4194304,
    maxSlugBytes: 128,
    maxPathBytes: 1024,
    maxPathDepth: 16,
    maxAssetBytes: 4194304,
    maxUnitBytes: 67108864,
    maxAssetsPerUnit: 512,
    maxContentTypeBytes: 128,
    maxRenderBytes: 4194304,
    renderTimeoutMs: 1e4,
    maxPresentationBytes: 65536,
    allowedHostsMax: 64,
    maxConcurrentRequests: 128,
    requestsPerSecPerIp: 100,
    rateBurst: 200,
    assetCacheMaxAgeSec: 86400
  }),
  guest: Object.freeze({
    sessionTtlMs: 36e5,
    sessionIdleTtlMs: 9e5,
    sessionRotationIntervalMs: 9e5,
    sessionMaxActive: 1024,
    sessionMaxPerIp: 64,
    sessionOutstandingMax: 1,
    sessionIssueRatePerMinutePerIp: 60,
    sessionIssueBurst: 120,
    requestsPerSecPerSession: 50,
    rateBurst: 100,
    sessionStoreMaxBytes: 4194304,
    sessionRecordMaxBytes: 16384,
    sweepIntervalMs: 6e4,
    sweepLimitMax: 256
  }),
  viewer: Object.freeze({
    sessionTtlMs: 36e5,
    sessionIdleTtlMs: 9e5,
    sessionRotationIntervalMs: 9e5,
    sessionMaxActive: 1024,
    sessionMaxPerHost: 64,
    sessionOutstandingMax: 1,
    sessionIssueRatePerMinutePerIp: 60,
    sessionIssueBurst: 120,
    requestsPerSecPerSession: 50,
    rateBurst: 100,
    sessionStoreMaxBytes: 4194304,
    sessionRecordMaxBytes: 16384,
    sweepIntervalMs: 6e4,
    sweepLimitMax: 256,
    claimMaxBytes: 16384
  }),
  bundle: Object.freeze({
    maxBundleBytes: 67108864,
    maxManifestBytes: 1048576,
    maxSignatureBytes: 65536,
    maxArtifacts: 256,
    maxFiles: 4096,
    maxPathBytes: 1024,
    maxPathDepth: 16,
    maxAppNamespaceBytes: 128,
    maxPublisherKeys: 256,
    maxTrustRecords: 256,
    trustStoreMaxBytes: 1048576,
    verifyTimeoutMs: 3e4,
    installRatePerMinute: 10
  }),
  bridge: Object.freeze({
    connectTimeoutMs: 15e3,
    handshakeTimeoutMs: 1e4,
    keepaliveIntervalMs: 3e4,
    keepaliveTimeoutMs: 9e4,
    reconnectBackoffMinMs: 1e3,
    reconnectBackoffMaxMs: 6e4,
    reconnectJitterRatio: 0.2,
    reconnectMaxAttempts: 10,
    maxTargets: 16,
    maxMessageBytes: 1048576,
    maxQueuedFrames: 256,
    maxStaticAddressBytes: 512,
    certRefreshIntervalMs: 3e5
  }),
  admin: Object.freeze({
    maxRoutes: 64,
    maxPanels: 64,
    maxRoutesPerModule: 16,
    maxPanelsPerModule: 8,
    routeMaxPathBytes: 256,
    routeMaxMethods: 8,
    panelMaxBytes: 262144,
    panelRegistrationMaxBytes: 65536,
    panelRenderTimeoutMs: 5e3,
    routeRatePerMinute: 120,
    panelMaxSections: 64
  }),
  contentStore: Object.freeze({
    maxAssetBytes: 4194304,
    maxUnitBytes: 67108864,
    maxAssetsPerUnit: 512,
    maxHostedUnits: 1e4,
    maxPathBytes: 1024,
    maxPathDepth: 16,
    maxSegmentBytes: 255,
    maxListingEntries: 1e4,
    maxListingBytes: 2097152,
    maxContentTypeBytes: 128,
    maxUnitMetadataBytes: 1048576,
    writeRatePerSec: 50,
    writeBurst: 100,
    globalTempMaxBytes: 16777216,
    perUnitTempMaxBytes: 8388608,
    quotaPolicy: "none-monitored",
    usageReportIntervalMs: 3e5,
    usageAlertBytes: 1073741824,
    freeSpaceReserveBytes: 268435456,
    optionalQuotaBytes: 0
  }),
  scopedService: Object.freeze({
    tokenMinBytes: 32,
    tokenMaxBytes: 512,
    maxCredentials: 1024,
    credentialRecordMaxBytes: 8192,
    defaultLifetimeMs: 2592e6,
    maxLifetimeMs: 7776e6,
    provisionRatePerMinute: 30
  }),
  ingest: Object.freeze({
    maxRequestBytes: 1048576,
    maxResponseBytes: 1048576,
    timeoutMs: 15e3,
    maxConcurrentRequests: 64,
    requestsPerSecPerCredential: 50,
    rateBurst: 100
  }),
  fileAccess: Object.freeze({
    maxEventBytes: 4096,
    logMaxEntries: 1e4,
    logMaxBytes: 8388608,
    checkpointIntervalEvents: 1e3,
    reconstructionPageEntries: 500,
    maxEventsPerModulePerSec: 100,
    maxEventsPerModuleBurst: 200
  }),
  auth: Object.freeze({
    reauthFreshnessMs: 3e5,
    oidcStateTtlMs: 6e5,
    oidcNonceTtlMs: 6e5,
    clockSkewMaxMs: 6e4
  })
});
var ASTRAL_FAULT_POINTS = Object.freeze([
  "admin.before-panel-register",
  "admin.before-panel-render",
  "admin.before-route-dispatch",
  "admin.before-route-register",
  "auth.before-guest-session-issue",
  "auth.before-guest-session-revoke",
  "auth.before-guest-session-rotate",
  "auth.before-public-viewer-session-issue",
  "auth.before-public-viewer-session-rotate",
  "auth.before-public-viewer-session-revoke",
  "auth.before-scoped-credential-provision",
  "auth.before-scoped-credential-revoke",
  "auth.before-scoped-credential-rotate",
  "bridge.after-connect",
  "bridge.after-disconnect",
  "bridge.after-state-transition",
  "bridge.before-connect",
  "bridge.before-disconnect",
  "bridge.before-state-transition",
  "bundle.after-artifact-write",
  "bundle.after-verify-before-commit",
  "bundle.before-artifact-write",
  "bundle.before-verify",
  "content.after-asset-commit",
  "content.before-asset-commit",
  "content.before-quarantine-rename",
  "host.before-ingestion-dispatch",
  "public.after-projection-render",
  "public.before-asset-serve",
  "public.before-projection-render"
]);
var ASTRAL_PARITY_MATRIX = Object.freeze([
  {
    area: "shared contracts/census",
    reading: "parity",
    surface: "records, ports, cookie descriptors, bounds, profile entries and refusal names in this file",
    stillRequired: "the whole file; `MainHalfCtx` carries the eleventh door"
  },
  {
    area: "content store",
    reading: "parity",
    surface: "binary `content/` store, digest/CAS, atomic writes, path jail, file-access events, reconstruction",
    stillRequired: "Stage B"
  },
  {
    area: "content door and visibility",
    reading: "parity",
    surface: "`ContentDoor` on every main half; `public`/`authenticated` gate",
    stillRequired: "the door answers `content-store-unavailable` until Stage B lands the store"
  },
  {
    area: "scoped credentials and ingestion",
    reading: "parity",
    surface: "hash-only credential store, Bearer and bridge-mTLS equivalence, non-public `pushGraph` ingestion",
    stillRequired: "Stage C"
  },
  {
    area: "guest and viewer sessions",
    reading: "parity",
    surface: "guest session, viewer auth state/session/cookies, OIDC claim mapping",
    stillRequired: "Stage D; no operator arm is ever reachable from them"
  },
  {
    area: "signed bundles",
    reading: "parity",
    surface: "Ed25519 manifest/trust/install records, assembly identity, quarantine, operator/stdio-only installer",
    stillRequired: "Stage E; the host holds public keys only"
  },
  {
    area: "host bridge",
    reading: "parity",
    surface: "`BridgePort` status/connect/disconnect, outbound mTLS by vault reference",
    stillRequired: "Stage F; no phase-1 cache"
  },
  {
    area: "tool exposure and admin registry",
    reading: "parity",
    surface: "exposure metadata and filtering, admin route/panel registry, re-auth and CSRF",
    stillRequired: "Stage G"
  },
  {
    area: "admin transport",
    reading: "open",
    surface: "the operator-origin HTTP route",
    stillRequired: "the operator has not settled IPC/settings-panel dispatch versus a route; the registry contract is parity either way"
  },
  {
    area: "public host configuration",
    reading: "parity",
    surface: "naming, validation, precedence and a secret-free status shape",
    stillRequired: "Stage G; the LISTENER is the exception below"
  },
  {
    area: "public HTTP serving",
    reading: "exception",
    surface: "no public origin, no `GET /<slug>`, no asset serving, no rate/concurrency arm at a listener",
    stillRequired: "the projection contract, sanitizer, visibility gate and `PublicContentProviderPort` (Stage B); `D-632`"
  },
  {
    area: "TLS/ACME/SNI and trusted proxy",
    reading: "exception",
    surface: "no certificate lifecycle, no SNI swap, no ACME order, no proxy trust decision at a listener",
    stillRequired: "the shared config/status types and the refusal names above, published even though nothing binds (`D-632`)"
  },
  {
    area: "app and operator cookies",
    reading: "exception",
    surface: "no `provident_app_session`, no `provident_operator_admin`: Electron has no app-origin HTTP surface",
    stillRequired: "the window/OS session remains the app authority; the public cookies above are still defined (`D-632`)"
  }
]);

// src/main/tabs-record/index.ts
var TABS_ORDER_ADDRESS = ["tabs", "order"];
var ORDER_SEAT_KEY = TABS_ORDER_ADDRESS[1];

// src/renderer/secure-panels.ts
var HISTORY_LIST_MAX = 8;
var HISTORY_TEXT_OF = `function (entries) {
  if (!entries || !entries.length) return '(no committed changes this process)';
  return entries.slice().reverse().slice(0, ${String(HISTORY_LIST_MAX)}).map(function (e) {
    return e.cursor + ' \xB7 ' + e.kind + ' ' + JSON.stringify(e.path) + ' \u2192 ' + e.changedTo;
  }).join('\\n');
}`;
var HISTORY_APPLY_OF = `function (ctx, text) {
  var all = ctx.tree.allNodes();
  var view = all.find(function (n) { return n && n.props && n.props.id === 'data-history-list'; });
  if (!view) return;
  try { ctx.clientAPI.apply(view.id, [{ targetProp: 'content', mode: 'replace', value: text }]); } catch (e) { void e; }
}`;
var HISTORY_REFRESH_BODY = `function (ctx) {
  var d = window && window.provident && window.provident.data;
  if (!d) return;
  var textOf = ${HISTORY_TEXT_OF};
  var apply = ${HISTORY_APPLY_OF};
  d.journal({}).then(function (answer) {
    var entries = answer && answer.entries ? answer.entries : [];
    apply(ctx, textOf(entries));
  });
}`;
var HISTORY_UNDO_BODY = `function (ctx) {
  var d = window && window.provident && window.provident.data;
  if (!d || typeof d.rollback !== 'function') return;
  var textOf = ${HISTORY_TEXT_OF};
  var apply = ${HISTORY_APPLY_OF};
  d.journal({}).then(function (answer) {
    var entries = answer && answer.entries ? answer.entries : [];
    if (!entries.length) return null;
    return d.rollback({ cursor: entries[entries.length - 1].cursor });
  }).then(function (rolled) {
    if (!rolled) return null;
    return d.journal({});
  }).then(function (answer) {
    if (!answer) return;
    apply(ctx, textOf(answer.entries || []));
  });
}`;
var REGISTER_APPLY_OF = `function (ctx, id, text) {
  var all = ctx.tree.allNodes();
  var view = all.find(function (n) { return n && n.props && n.props.id === id; });
  if (!view) return;
  try { ctx.clientAPI.apply(view.id, [{ targetProp: 'content', mode: 'replace', value: text }]); } catch (e) { void e; }
}`;
var REGISTER_REFRESH_BODY = `function (ctx) {
  var d = window && window.provident && window.provident.data;
  if (!d) return;
  var apply = ${REGISTER_APPLY_OF};
  d.list({}).then(function (answer) {
    var paths = answer && answer.paths ? answer.paths : [];
    apply(ctx, 'data-register-list', paths.length ? paths.map(function (path) { return JSON.stringify(path); }).join('\\n') : '(the profile holds no row)');
  });
}`;
var REGISTER_READ_BODY = `function (ctx) {
  var d = window && window.provident && window.provident.data;
  if (!d) return;
  var apply = ${REGISTER_APPLY_OF};
  var all = ctx.tree.allNodes();
  var input = all.find(function (n) { return n && n.props && n.props.id === 'data-register-path'; });
  var raw = input && input.props ? String(input.props['value'] == null ? '' : input.props['value']) : '';
  // **THE LIST IS THE SECOND SOURCE OF THE PATH** (D-437): an empty field reads the FIRST listed address, so the common
  // drill-down costs no typing; a typed JSON array still wins when the field carries one.
  if (raw === '') {
    var list = all.find(function (n) { return n && n.props && n.props.id === 'data-register-list'; });
    raw = list && typeof list.content === 'string' ? String(list.content).split('\\n')[0] : '';
  }
  var path;
  try { path = JSON.parse(raw); } catch (e) { apply(ctx, 'data-register-value', 'a path is a JSON array, e.g. ["tabs"]'); return; }
  if (!Array.isArray(path)) { apply(ctx, 'data-register-value', 'a path is a JSON array, e.g. ["tabs"]'); return; }
  d.read({ path: path }).then(function (answer) {
    apply(ctx, 'data-register-value', JSON.stringify(answer, null, 2));
  });
}`;

// src/renderer/auth-panels.ts
var readErrorBody = `function (ctx, answer) {
  if (!answer || answer.status !== 'refused') return;
  var all = ctx.tree.allNodes();
  var err = all.find(function (n) { return n && n.props && n.props.id === 'auth-error'; });
  if (!err) return;
  ctx.clientAPI.apply(err.id, [{ targetProp: 'content', mode: 'replace', value: answer.message || 'the sign-in did not answer' }]);
}`;
var loginBody = `function (ctx) {
  var s = window && window.provident && window.provident.auth;
  if (!s) return;
  var all = ctx.tree.allNodes();
  function read(id) { var n = all.find(function (x) { return x && x.props && x.props.id === id; }); return n && typeof n.content === 'string' ? n.content : ''; }
  var p = s.loginLocal(read('auth-user-value'), read('auth-pass-value'));
  if (!p || typeof p.then !== 'function') return;
  p.then(function (a) { (${readErrorBody})(ctx, a); })['catch'](function () {});
}`;
var setupBody = `function (ctx) {
  var s = window && window.provident && window.provident.auth;
  if (!s) return;
  var all = ctx.tree.allNodes();
  function read(id) { var n = all.find(function (x) { return x && x.props && x.props.id === id; }); return n && typeof n.content === 'string' ? n.content : ''; }
  var p = s.setupLocal(read('auth-user-value'), read('auth-pass-value'));
  if (!p || typeof p.then !== 'function') return;
  p.then(function (a) { (${readErrorBody})(ctx, a); })['catch'](function () {});
}`;
var osBody = `function (ctx) {
  var s = window && window.provident && window.provident.auth;
  if (!s) return;
  var p = s.loginOs();
  if (!p || typeof p.then !== 'function') return;
  p.then(function (a) { (${readErrorBody})(ctx, a); })['catch'](function () {});
}`;

// src/renderer/auth-admin.ts
var refresh = `window.provident.auth.openAdmin()`;
var usePassphrase = `function (ctx) {
  var s = window.provident && window.provident.auth;
  if (!s) return;
  var el = document.getElementById('auth-admin-pass');
  var value = el && typeof el.value === 'string' ? el.value : '';
  if (value === '') return;
  s.setVaultPassphrase(value).then(function () { ${refresh}; });
  void ctx;
}`;

// src/shared/registry/index.ts
var EMPTY_ENTRIES = Object.freeze([]);

// src/renderer/renderer.ts
function zoneExtentOf(axis) {
  try {
    if (typeof window === "undefined") return null;
    const raw = axis === "x" ? window.innerWidth : window.innerHeight;
    return typeof raw === "number" && Number.isFinite(raw) && raw > 0 ? raw : null;
  } catch {
    return null;
  }
}
function dataRoute(verb, payload) {
  const member = typeof window === "undefined" ? void 0 : window.provident?.data;
  if (member === void 0) {
    return Promise.resolve({
      status: "refused",
      reason: "store-unreachable",
      message: "no `data` member on the preload bridge: this realm has no route to the profile register, so no store was consulted"
    });
  }
  switch (verb) {
    case "read":
      return member.read(payload);
    case "write":
      return member.write(payload);
    case "delete":
      return member.delete(payload);
    case "list":
      return member.list(payload);
    case "journal":
      return member.journal(payload);
    case "rollback":
      return member.rollback(payload);
  }
}
if (false) {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => void main());
  } else {
    void main();
  }
}
function adjustableMemberNameOf(zone) {
  return zone === "top" || zone === "bottom" ? "width" : "height";
}
function adjustableFigureOf(pane) {
  return pane[adjustableMemberNameOf(pane.zone)];
}
function createPaneDrag(backing, source2) {
  const backingRecord = backing ?? null;
  const view = backingRecord?.view ?? null;
  const ghostTargetOf = () => {
    const held = backingRecord?.ghostTarget;
    if (typeof held === "function") {
      try {
        return held();
      } catch {
        return null;
      }
    }
    return held ?? null;
  };
  const headElementOf = (paneId) => {
    const resolve = backingRecord?.headElementOf;
    if (typeof resolve !== "function") return null;
    try {
      return resolve.call(null, paneId);
    } catch {
      return null;
    }
  };
  const addressesIn = () => {
    let raw = backingRecord?.addressing;
    if (typeof raw === "function") {
      try {
        raw = raw();
      } catch {
        raw = null;
      }
    }
    if (!Array.isArray(raw)) return [];
    return raw.filter((entry) => {
      if (entry === null || typeof entry !== "object") return false;
      const held = entry;
      return typeof held.handleId === "string" && held.handleId.length > 0 && typeof held.paneId === "string" && held.paneId.length > 0;
    });
  };
  const declaredPaneFor = (handleId) => {
    try {
      const declared = addressesIn().find((entry) => entry.handleId === handleId);
      return declared === void 0 ? null : declared.paneId;
    } catch {
      return null;
    }
  };
  const paneOfKey = (key) => declaredPaneFor(key) ?? DEFAULT_PANE_ID;
  const paneIdOf = (element, token) => {
    const viaElement = element?.id;
    if (typeof viaElement === "string" && viaElement.length > 0) return declaredPaneFor(viaElement) ?? viaElement;
    if (typeof token === "string" && token.length > 0) return declaredPaneFor(token) ?? token;
    return DEFAULT_PANE_ID;
  };
  const paneMemberOf = (id) => {
    if (view !== null) {
      try {
        const held = view.shape().panes.find((pane) => pane.id === id);
        if (held !== void 0) return adjustableMemberNameOf(held.zone);
      } catch {
      }
    }
    return adjustableMemberNameOf(defaultPaneGeometry(id).zone);
  };
  if (view === null) {
    console.warn("[provident-renderer] the pane drag has NO view client \u2014 this composition's writes reach no crossing (said ONCE here; the three per-turn statements stay silent while this stands)");
  }
  const reportUnreached = (what, statement) => {
    if (statement === null || typeof statement !== "object") return;
    const held = statement;
    if (held.status !== "absent") return;
    const reason = typeof held.reason === "string" ? held.reason : "no reason stated";
    console.warn(`[provident-renderer] ${what}: the write went NOWHERE (reason=${reason}) \u2014 no receipt is owed, so nothing else will report it`);
  };
  const reportReceipt = (receipt) => {
    const outcome = receipt;
    if (outcome === null || outcome === void 0) return;
    if (outcome.route !== "pane" && outcome.route !== "drag" && outcome.route !== "zone") return;
    if (outcome.status === "refused") {
      const reason = typeof outcome.reason === "string" ? outcome.reason : "unspecified";
      const message = typeof outcome.message === "string" ? outcome.message : "no message";
      console.error(`[provident-renderer] ${String(outcome.route)} write REFUSED (reason=${reason}): ${message}`);
      return;
    }
    if (outcome.status === "unread") {
      const reason = typeof outcome.reason === "string" ? outcome.reason : "unspecified";
      console.warn(`[provident-renderer] ${String(outcome.route)} write LOST its answer (reason=${reason}) \u2014 a boundary that did not speak is no state of the record`);
    }
  };
  if (view !== null) {
    const register2 = view.onWriteOutcome;
    if (typeof register2 === "function") {
      try {
        ;
        register2.call(view, reportReceipt);
      } catch {
      }
    }
  }
  const gestures = /* @__PURE__ */ new Map();
  const move = (key, preview) => {
    try {
      const size = preview?.value;
      if (typeof size !== "number" || !Number.isFinite(size) || size < 0) return;
      gestures.set(key, { erased: false });
      const paneId = paneOfKey(key);
      if (view !== null) reportUnreached("the drag move", view.commitDrag(paneId, { [paneMemberOf(paneId)]: size }));
    } catch {
    }
  };
  const readPaneSize = (element, token) => {
    const id = paneIdOf(element, token);
    const measured = adjustableFigureOf(defaultPaneGeometry(id));
    if (view === null) return measured;
    try {
      return view.paneSizeOf(id);
    } catch {
      return measured;
    }
  };
  const headExtentOf = (paneId) => {
    const member = paneMemberOf(paneId);
    const head = headElementOf(paneId);
    if (head === null || head === void 0) return null;
    const holder = head;
    const style = holder.style;
    const rect = holder.getBoundingClientRect;
    if (style === null || style === void 0) return null;
    if (typeof rect !== "function") return null;
    const set = style.setProperty;
    const remove2 = style.removeProperty;
    if (typeof set !== "function" || typeof remove2 !== "function") return null;
    const write2 = set;
    const erase = remove2;
    let prior = "";
    try {
      const read = style.getPropertyValue;
      if (typeof read === "function") {
        const held = read.call(style, member);
        if (typeof held === "string") prior = held;
      }
      write2.call(style, member, "min-content");
      const box = rect.call(head);
      if (box === null || typeof box !== "object") return null;
      const figure = box[member];
      if (typeof figure !== "number" || !Number.isFinite(figure) || figure <= 0) return null;
      return Math.ceil(figure);
    } catch {
      return null;
    } finally {
      try {
        if (prior === "") erase.call(style, member);
        else write2.call(style, member, prior);
      } catch {
      }
    }
  };
  const withHeadFloor = (pair, floor) => {
    if (floor === null) return pair;
    const holder = pair;
    let low;
    let high;
    try {
      low = holder === null || holder === void 0 ? void 0 : holder.min;
      high = holder === null || holder === void 0 ? void 0 : holder.max;
    } catch {
      return pair;
    }
    if (typeof low !== "number" || !Number.isFinite(low)) return pair;
    if (low >= floor) return pair;
    return { min: floor, max: high };
  };
  const readPaneBounds = (element, token) => {
    const id = paneIdOf(element, token);
    const measured = defaultPaneGeometry(id).bounds ?? DEFAULT_PANE_BOUNDS;
    const fallback = { min: measured.min, max: measured.max };
    const floor = headExtentOf(id);
    if (view === null) return withHeadFloor(fallback, floor);
    try {
      const stored = view.paneBoundsOf(id);
      if (stored !== void 0) return withHeadFloor(stored, floor);
      let zone;
      try {
        zone = view.shape().panes.find((pane) => pane.id === id)?.zone;
      } catch {
        zone = void 0;
      }
      if (zone !== void 0) {
        const extent = zoneExtentOf(zone === "top" || zone === "bottom" ? "x" : "y");
        if (extent !== null) return withHeadFloor({ min: fallback.min, max: extent }, floor);
      }
      return withHeadFloor({ min: fallback.min, max: fallback.max }, floor);
    } catch {
      return withHeadFloor({ min: fallback.min, max: fallback.max }, floor);
    }
  };
  const release2 = (gestureId, final, sink) => {
    try {
      if (typeof final !== "number" || Number.isNaN(final)) return;
      const paneId = paneOfKey(gestureId);
      const standing = readPaneSize({}, paneId);
      if (typeof standing === "number" && Number.isFinite(standing)) {
        const narrowed = clampToBounds(standing, readPaneBounds({}, paneId));
        if (Number.isNaN(narrowed)) return;
      }
      if (typeof sink === "function") {
        ;
        sink.call(null, final);
      }
      if (view !== null) reportUnreached("the pane commit", view.commitPane(paneId, { [paneMemberOf(paneId)]: final }));
      endReading(gestureId);
    } catch {
    }
  };
  const endReading = (key) => {
    try {
      const prior = gestures.get(key);
      if (prior?.erased === true) return;
      gestures.set(key, { erased: true });
      if (view !== null) reportUnreached("the drag clear", view.clearDrag());
    } catch {
    }
  };
  let ghostEpoch = 0;
  const clearGhost = () => {
    try {
      const holder = ghostTargetOf();
      if (holder === null || holder === void 0) return;
      if (typeof holder.removeAttribute !== "function") return;
      holder.removeAttribute.call(holder, "data-ghost");
    } catch {
    }
  };
  const settleGhost = (epoch, answer) => {
    if (epoch !== ghostEpoch) return;
    try {
      const record = answer;
      const node = record !== null && record !== void 0 && typeof record === "object" && record.status === "read" ? record.value : null;
      if (node === null || typeof node !== "object" || Array.isArray(node)) {
        clearGhost();
        return;
      }
      const branch = node;
      if (branch["_tier"] !== "temp") {
        clearGhost();
        return;
      }
      const member = branch[DEFAULT_PANE_ID];
      if (member === null || typeof member !== "object" || Array.isArray(member)) {
        clearGhost();
        return;
      }
      const carried = member[paneMemberOf(DEFAULT_PANE_ID)];
      const size = carried !== null && typeof carried === "object" && !Array.isArray(carried) ? carried.value : carried;
      if (typeof size !== "number" || !Number.isFinite(size) || size < 0) {
        clearGhost();
        return;
      }
      const holder = ghostTargetOf();
      if (holder === null || holder === void 0 || typeof holder.setAttribute !== "function") return;
      holder.setAttribute.call(holder, "data-ghost", "temp");
    } catch {
      clearGhost();
    }
  };
  const renderGhost = () => {
    ghostEpoch += 1;
    const epoch = ghostEpoch;
    try {
      void dataRoute("read", { path: ["drag"], host: "realm" }).then(
        (answer) => {
          settleGhost(epoch, answer);
        },
        () => {
          settleGhost(epoch, null);
        }
      );
    } catch {
      clearGhost();
    }
  };
  return {
    /** §2.1 A (startSizeOf) — the shape's size read. */
    startSizeOf: (element, token) => readPaneSize(element, token),
    /** §2.1 A (boundsOf) — the shape's bounds read; the pair is handed through AS
     *  STORED, never a policy clamped here (M-3). */
    boundsOf: (element, token) => readPaneBounds(element, token),
    move,
    release: release2,
    cancel: (gestureId) => endReading(gestureId),
    renderGhost
  };
}

// demo/pane-drag-demo/stub-view.ts
var ZONES = [];
var DRAG_ADDRESS = ["drag"];
var copyOf = (pane) => {
  const copy = { id: pane.id, width: pane.width, height: pane.height };
  if (pane.bounds !== void 0) copy.bounds = { min: pane.bounds.min, max: pane.bounds.max };
  if (pane.zone !== void 0) copy.zone = pane.zone;
  return copy;
};
function createStubView() {
  const family = /* @__PURE__ */ new Map();
  const logged = [];
  let dragFamily = null;
  const drag2 = () => {
    const standing = dragFamily;
    return {
      address: [...DRAG_ADDRESS],
      present: standing !== null,
      members: standing === null ? [] : [...standing.entries()].map(([id, placement]) => ({
        id,
        member: placement.member,
        value: placement.value
      }))
    };
  };
  const panes = () => [...family.values()].map(copyOf);
  const seed = (id) => {
    family.set(id, copyOf(paneGeometryIn([], id).pane));
  };
  seed(DEFAULT_PANE_ID);
  const writeMember = (id, member, value) => {
    const held = family.get(id);
    const base = held === void 0 ? copyOf(paneGeometryIn([], id).pane) : copyOf(held);
    const next = {
      id: base.id,
      width: base.width,
      height: base.height
    };
    if (base.bounds !== void 0) next.bounds = { min: base.bounds.min, max: base.bounds.max };
    if (base.zone !== void 0) next.zone = base.zone;
    if (member === "bounds") next.bounds = { min: value.min, max: value.max };
    else next[member] = value;
    family.set(id, next);
  };
  const setWidth = (id, width) => {
    writeMember(id, "width", width);
  };
  const setBounds = (id, bounds) => {
    writeMember(id, "bounds", { min: bounds.min, max: bounds.max });
  };
  const reset = (id) => {
    if (id === void 0) {
      family.clear();
      seed(DEFAULT_PANE_ID);
      return;
    }
    family.set(id, paneGeometryIn([], id).pane);
  };
  const members = {
    /** **THE DEMO'S OPERATIVE MEMBER READ — ONE NUMBER, AND ITS AXIS NAMED**: this page's gesture is horizontal (pointer-x
     *  onto `style.width`), so the member it reads is the pane's `width`, the same member the control writes and the release
     *  commits. The app's `pane-a` is stage-resident and its client read answers `height`; the two are one client member with
     *  two subjects, each stating its own axis, and the demo's figures are the ones its `size` used to carry (`D-189`). */
    paneSizeOf(id) {
      return paneGeometryIn(panes(), id).pane.width;
    },
    /** **THE DRAG'S BOUNDS READ** — the pair as stored; a pane the family does not name gets the measured default pair, and
     *  a pane storing none answers none rather than an invented one (`D-186`). */
    paneBoundsOf(id) {
      const pane = paneGeometryIn(panes(), id).pane;
      return pane.bounds === void 0 ? void 0 : { min: pane.bounds.min, max: pane.bounds.max };
    },
    /** **THE ZONE READ** — `zoneIn`'s measured missing arm: `null`, never an invented geometry (`D-91`). */
    zoneOf(id) {
      return zoneIn(ZONES, id);
    },
    /** **THE ROUTE THE RELEASE WRITES THROUGH** — see this file's header: composed here, answered as the client answers. */
    commitPane(id, geometry) {
      const record = geometry ?? null;
      if (record !== null && record !== void 0) {
        for (const member of ["width", "height"]) {
          const held = record[member];
          if (typeof held === "number" && Number.isFinite(held) && held >= 0) writeMember(id, member, held);
        }
        const pair = record.bounds;
        if (pair !== null && typeof pair === "object" && !Array.isArray(pair)) {
          const min = pair.min;
          const max = pair.max;
          if (typeof min === "number" && typeof max === "number" && Number.isFinite(min) && Number.isFinite(max) && min <= max) {
            writeMember(id, "bounds", { min, max });
          }
        }
      }
      logged.push({ id, geometry });
      return { status: "sent" };
    },
    /** **THE DRAG'S MOVE ROUTE — ONE WHOLE VALUE THE CALLER FORMATTED** (`D-132`, `D-135`, `D-136`): the placement the
     *  composition's `move` read — **`{width}` or `{height}`, the pane's ADJUSTABLE member and no other** (`D-189`, `D-190`)
     *  — written as the family's single member because the composition drags one pane. A value its own shape arms cannot read
     *  (no id, no axis-named member, a figure that is not finite and non-negative) writes NOTHING and leaves what stands
     *  standing — the crossing's judgement, answered here from the same facts and added to. */
    commitDrag(id, geometry) {
      const record = geometry ?? null;
      if (id.length > 0 && record !== null && record !== void 0) {
        for (const member of ["width", "height"]) {
          const held = record[member];
          if (typeof held === "number" && Number.isFinite(held) && held >= 0) {
            dragFamily = /* @__PURE__ */ new Map([[id, { id, member, value: held }]]);
            break;
          }
        }
      }
      return { status: "sent" };
    },
    /** **THE DRAG'S END — THE FAMILY IS DELETED WHOLE** (`D-132`, `D-140`): the act carries NO argument, and the address
     *  answers absent afterwards whether or not it stood — never a placeholder written to stand in for a gesture's end. */
    clearDrag() {
      dragFamily = null;
      return { status: "sent" };
    }
  };
  return {
    members,
    panes,
    drag: drag2,
    geometryOf: (id) => paneGeometryIn(panes(), id),
    setWidth,
    setBounds,
    reset,
    writes: () => [...logged]
  };
}

// demo/pane-drag-demo/demo.ts
var app = document.getElementById("app");
if (app === null) throw new Error("demo: the page carries no #app root");
var handleHolder = document.querySelector("[data-gutter-handle]");
var targetHolder = document.querySelector("[data-gutter-target]");
var statusHolder = document.getElementById("gutter-status");
var paneWidthNode = document.getElementById("pane-width");
var stubReadingNode = document.getElementById("stub-reading");
var dragReadingNode = document.getElementById("drag-reading");
var zoneReadingNode = document.getElementById("zone-reading");
if (handleHolder === null) throw new Error("demo: the page carries no [data-gutter-handle]");
if (targetHolder === null) throw new Error("demo: the page carries no [data-gutter-target]");
if (statusHolder === null) throw new Error("demo: the page carries no #gutter-status (the release SINK)");
var handle = handleHolder;
var target = targetHolder;
var statusNode = statusHolder;
var stub = createStubView();
var source = domEventSource();
var drag = createPaneDrag({ view: stub.members }, source);
var session = createGestureSession({
  source,
  commit: () => void 0
});
var seams = gutterSeamExample();
var pressX = 0;
handle.addEventListener("pointerdown", (event) => {
  pressX = event.clientX;
  try {
    handle.setPointerCapture(event.pointerId);
  } catch {
  }
});
var observed = {
  starts: [],
  boundsReads: [],
  releases: [],
  sinkWrites: [],
  previews: 0,
  lastPreview: null,
  attachRefusals: 0
};
var write = (value) => {
  const carried = typeof value === "string" ? value : String(value);
  observed.sinkWrites.push(value);
  statusNode.textContent = `release: committed ${carried}`;
  renderReadouts();
};
var gestureIdOf = (gesture) => {
  const held = gesture?.id;
  return typeof held === "string" ? held : "";
};
var GESTURE_KEY = gestureIdOf(handle);
var applyPreview = (state) => {
  const held = state;
  const value = held?.value;
  if (typeof value !== "number" || !Number.isFinite(value)) return;
  observed.previews += 1;
  observed.lastPreview = { value, token: held?.token, valid: held?.valid === true, resizable: held?.resizable === true };
  target.style.width = `${String(value)}px`;
  if (held?.valid === true) drag.move(GESTURE_KEY, state);
  if (held?.valid === false) drag.cancel(GESTURE_KEY);
  renderReadouts();
};
var affordance = createGutterAffordance({
  session,
  source,
  element: handle,
  target,
  /** THE DEMO'S MAPPING — see this file's header: `start + (pointer.x − pressX)`, so a drag of `dx` changes the size by `dx`. */
  sizeFromPointer: (pointer, start) => start + (pointer.x - pressX),
  pointerOf: seams.pointerOf,
  axisOf: seams.axisOf,
  /** THE DEMO'S CURSOR TABLE, keyed by the token the example's `axisOf` answers for THIS handle (`pane-a`). */
  cursorOf: (token) => ({ cursor: token === DEFAULT_PANE_ID ? "col-resize" : void 0 }),
  applyPreview,
  applyCursor: seams.applyCursor,
  startSizeOf: (element, token) => {
    const answer = drag.startSizeOf(element, token);
    observed.starts.push(answer);
    renderReadouts();
    return answer;
  },
  boundsOf: (element, token) => {
    const answer = drag.boundsOf(element, token);
    observed.boundsReads.push(answer);
    renderReadouts();
    return answer;
  },
  resizableOf: seams.resizableOf,
  moveTypeOf: () => POINTER_TYPES.move,
  /** **THE SINGLE SINK WRITER IS `release`** (`D-117`): the sink first (this page's status node), then the route. */
  commit: (gesture, value) => {
    observed.releases.push({ value, gestureId: gestureIdOf(gesture) });
    drag.release(gestureIdOf(gesture), value, write);
    renderGeometry();
    renderReadouts();
  }
});
if (!affordance.attach()) {
  observed.attachRefusals += 1;
  throw new Error("demo: the gutter affordance REFUSED to attach \u2014 the pane drag is inert");
}
var geometryOfPane = () => stub.geometryOf(DEFAULT_PANE_ID);
var boundsText = (pane) => pane.bounds === void 0 ? "none (the clamp is the layout's)" : `{${String(pane.bounds.min)}, ${String(pane.bounds.max)}}`;
var boundsOfPane = (pane) => pane.bounds === void 0 ? { min: DEFAULT_PANE_BOUNDS.min, max: DEFAULT_PANE_BOUNDS.max } : { min: pane.bounds.min, max: pane.bounds.max };
function renderGeometry() {
  const geometry = geometryOfPane();
  target.style.width = `${String(geometry.pane.width)}px`;
  if (paneWidthNode !== null) {
    paneWidthNode.textContent = `${String(geometry.pane.width)}\xD7${String(geometry.pane.height)}px \xB7 bounds ${boundsText(geometry.pane)}`;
  }
}
function renderReadouts() {
  const geometry = geometryOfPane();
  const unnamed = stub.geometryOf("pane-unknown");
  if (stubReadingNode !== null) {
    stubReadingNode.textContent = [
      `stub shape for ['panes'] \u2014 the demo's stand-in for the view record (no bridge on this page)`,
      `  pane-a        width=${String(geometry.pane.width)}  height=${String(geometry.pane.height)}  bounds=${boundsText(geometry.pane)}  source='${geometry.source}'`,
      `  pane-unknown  width=${String(unnamed.pane.width)}  height=${String(unnamed.pane.height)}  bounds=${boundsText(unnamed.pane)}  source='${unnamed.source}'  (the measured default, D-87)`,
      `  route         commitPane calls=${String(stub.writes().length)}  ${JSON.stringify(stub.writes())}`
    ].join("\n");
  }
  if (dragReadingNode !== null) {
    const sessionStats = session.stats();
    const affordanceStats = affordance.stats();
    const controllerStats = affordance.controller.stats();
    const lastStart = observed.starts.length === 0 ? "\u2014" : JSON.stringify(observed.starts[observed.starts.length - 1]);
    const lastBounds = observed.boundsReads.length === 0 ? "\u2014" : JSON.stringify(observed.boundsReads[observed.boundsReads.length - 1]);
    dragReadingNode.textContent = [
      `the gesture (every figure below is the app module's own counter)`,
      `  start read by the composition   ${lastStart}   (bounds ${lastBounds})`,
      `  session     ${JSON.stringify(sessionStats)}`,
      `  affordance  ${JSON.stringify(affordanceStats)}`,
      `  controller  ${JSON.stringify(controllerStats)}`,
      `  preview     ${JSON.stringify(observed.lastPreview)}   previews written=${String(observed.previews)}`,
      `  address     ['drag'] = ${JSON.stringify(stub.drag())}   (the composition's ONE write per move and its ending's delete, read at the address the record holds it \u2014 D-132: the surface keeps no member for it)`,
      `  releases    ${JSON.stringify(observed.releases)}   sink writes=${JSON.stringify(observed.sinkWrites)}`
    ].join("\n");
  }
  if (zoneReadingNode !== null) {
    zoneReadingNode.textContent = [
      `the zone family this page does not have`,
      `  zoneOf('zone-1') = ${JSON.stringify(stub.members.zoneOf("zone-1"))}   zoneIn's measured missing arm is null (D-91)`,
      `  decoy on the handle's parent: size=${String(handle.parentElement?.getAttribute("size"))} min=${String(handle.parentElement?.getAttribute("min"))} max=${String(handle.parentElement?.getAttribute("max"))} \u2014 NEVER read by the composition`
    ].join("\n");
  }
  if (observed.sinkWrites.length === 0) statusNode.textContent = "release: none yet";
}
function render() {
  renderGeometry();
  renderReadouts();
}
var control = (id) => document.getElementById(id);
var sizeStep = (delta) => {
  const current = geometryOfPane();
  stub.setWidth(DEFAULT_PANE_ID, clampToBounds(current.pane.width + delta, boundsOfPane(current.pane)));
  render();
};
control("ctl-size-inc")?.addEventListener("click", () => sizeStep(40));
control("ctl-size-dec")?.addEventListener("click", () => sizeStep(-40));
control("ctl-bounds-tight")?.addEventListener("click", () => {
  stub.setBounds(DEFAULT_PANE_ID, { min: 20, max: 180 });
  render();
});
control("ctl-bounds-default")?.addEventListener("click", () => {
  const measured = boundsOfPane(stub.geometryOf("pane-unknown").pane);
  stub.setBounds(DEFAULT_PANE_ID, { min: measured.min, max: measured.max });
  render();
});
control("ctl-reset")?.addEventListener("click", () => {
  stub.reset();
  render();
});
render();
window["__pgdemo"] = {
  read: () => ({
    stub: { panes: stub.panes(), writes: stub.writes() },
    geometry: {
      [DEFAULT_PANE_ID]: stub.geometryOf(DEFAULT_PANE_ID),
      "pane-unknown": stub.geometryOf("pane-unknown")
    },
    zone: stub.members.zoneOf("zone-1"),
    decoy: {
      size: handle.parentElement?.getAttribute("size") ?? null,
      min: handle.parentElement?.getAttribute("min") ?? null,
      max: handle.parentElement?.getAttribute("max") ?? null
    },
    probe: { starts: [...observed.starts], boundsReads: [...observed.boundsReads] },
    drag: {
      releases: [...observed.releases],
      sinkWrites: [...observed.sinkWrites],
      previews: observed.previews,
      preview: observed.lastPreview,
      surfaceDrag: stub.drag(),
      attachRefusals: observed.attachRefusals,
      status: statusNode.textContent
    },
    session: session.stats(),
    affordance: affordance.stats(),
    controller: affordance.controller.stats(),
    handle: { axis: handle.getAttribute("axis"), id: handle.id, cursor: handle.style.cursor },
    target: { width: target.style.width }
  })
};
