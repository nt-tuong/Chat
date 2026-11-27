import { useState } from 'react';
import { useForm } from 'react-hook-form';

// Models
import { INRadioItemProps } from '@/models/atoms';

// Components
import GRadio from '@/components/common/Radio';
import GCard from '@/components/common/Card';
import GBtn from '@/components/common/Button';

// CSS
import '@/styles/login.css';

export default function LoginPage() {
  const loginForm = useForm();
  const logo = require('@/assets/icons/ALSI/login_logo.svg');
  const [lang, setLang] = useState<string>('ja');
  const radioItems: INRadioItemProps[] = [
    { name: '日本語', value: 'ja', disabled: false },
    { name: 'English', value: 'en', disabled: false },
  ];

  const login = () => {
    // TODO implement logic login
    console.log('login');
  };

  const selected = (item: INRadioItemProps) => {
    setLang(item.value);
  };

  return (
    <>
      <div className='login-wrapper'>
        <GCard>
          <div className='login-logo'>
            <img src={logo} />
          </div>
          <div className='form-wrapper'>
            <div
              style={{
                width: '320px',
              }}
            >
              <div className='mb-6 w-100'>
                <label>ログインasd</label>
                <input type='text' v-model='account' className='form-control' />
              </div>
              <div className='mb-6 w-100'>
                <label>パスワード</label>
                <input
                  type='password'
                  v-model='password'
                  className='form-control'
                />
              </div>
              <div className='mb-6 w-100'>
                ``
                <label
                  style={{
                    display: 'block',
                  }}
                >
                  言語
                </label>
                <GRadio
                  className='form-control'
                  items={radioItems}
                  defaultValue={lang}
                  selected={selected}
                />
              </div>
              <div
                style={{
                  paddingTop: '24px',
                }}
              >
                <GBtn className='w-100' action={login} primary>
                  ログイン
                </GBtn>
              </div>
            </div>
          </div>
        </GCard>
      </div>
    </>
  );
}
