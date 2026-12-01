import {defineConfig,mergeConfig} from 'vite';
import original from './vite.config.js';

export default mergeConfig(original,defineConfig({
  define:{
    'import.meta.env.VITE_FIREBASE_PROJECT_ID':JSON.stringify('demo-parfumerie'),
    'import.meta.env.VITE_FIREBASE_API_KEY':JSON.stringify('demo-only'),
    'import.meta.env.VITE_FIREBASE_AUTH_DOMAIN':JSON.stringify('localhost'),
    'import.meta.env.VITE_FIREBASE_APP_ID':JSON.stringify('1:1:web:demo'),
  },
  plugins:[{name:'local-qa',enforce:'pre',transform(code,id){
    if(id.replaceAll('\\','/').endsWith('/src/firebase/index.js')){
      return code + `
        import {connectAuthEmulator} from 'firebase/auth';
        import {connectFirestoreEmulator} from 'firebase/firestore';
        if(app.options.projectId !== 'demo-parfumerie') throw Error('Not a demo project');
        connectAuthEmulator(auth,'http://127.0.0.1:9099',{disableWarnings:true});
        connectFirestoreEmulator(db,'127.0.0.1',8080);
      `;
    }
  }}],
}));
