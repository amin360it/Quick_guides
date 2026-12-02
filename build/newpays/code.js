// Provider-accurate code emitters for the Payments & Commerce guides.
//
// Two problems are fixed here relative to the original single switch:
//   1. Auth, create, refund and query samples are built from a facts table
//      keyed by guide, so bKash no longer gets a generic OAuth token call and
//      Stripe no longer gets an invented /oauth/token endpoint.
//   2. codeFor() accepts a lens index (0-4). Each chapter has five lens
//      sections; before, all five emitted the same two blocks. Now each lens
//      gets a different aspect (contract, call, scale, guard, verify), while
//      the two blocks per section and the tier counts stay unchanged.
'use strict';

// --- provider facts -------------------------------------------------------
// Only facts that shape a code sample live here. The prose profile stays in
// the data files. Bodies use sample values and environment placeholders.
const FACTS = {
  bkash: {
    auth: {
      mode: 'id_token', path: '/tokenized/checkout/token/grant', ct: 'json',
      headers: ['username: $BKASH_USERNAME', 'password: $BKASH_PASSWORD'],
      extras: ['X-App-Key: $BKASH_APP_KEY'],
      body: '{"app_key":"$BKASH_APP_KEY","app_secret":"$BKASH_APP_SECRET"}',
      header: 'Authorization', value: '$BKASH_ID_TOKEN', ttl: '3600s',
    },
    create: {
      method: 'POST', path: '/tokenized/checkout/create', ct: 'json',
      body: '{"mode":"0011","payerReference":"01712345678","callbackURL":"https://shop.test/pay/return","amount":"1500.00","currency":"BDT","intent":"sale","merchantInvoiceNumber":"ORD-1042"}',
    },
    query: { method: 'POST', path: '/tokenized/checkout/payment/status', ct: 'json', body: '{"paymentID":"TR0001"}' },
    refund: { method: 'POST', path: '/tokenized/checkout/payment/refund', ct: 'json', body: '{"paymentID":"TR0001","amount":"750.00","trxID":"TR0001","sku":"SKU-1"}' },
    capture: { method: 'POST', path: '/tokenized/checkout/execute', ct: 'json', body: '{"paymentID":"TR0001"}' },
    sampleId: 'TR0001',
  },
  nagad: {
    auth: { mode: 'bearer', header: 'Authorization', value: 'Bearer $NAGAD_TOKEN', ttl: 'session' },
    create: {
      method: 'POST', path: '/api/web/check-out/create', ct: 'json',
      body: '{"merchant_id":"sandbox_merchant","order_id":"ORD-1042","amount":"1500.00","currency":"BDT","callback_url":"https://shop.test/pay/return"}',
    },
    query: { method: 'POST', path: '/api/dfs/verify/payment', ct: 'json', body: '{"order_id":"ORD-1042"}' },
    refund: { method: 'POST', path: '/api/dfs/refund', ct: 'json', body: '{"order_id":"ORD-1042","amount":"750.00"}' },
    sampleId: 'ORD-1042',
  },
  'rocket-dbbl': {
    auth: { mode: 'bearer', header: 'Authorization', value: 'Bearer $ROCKET_TOKEN', ttl: 'session' },
    create: {
      method: 'POST', path: '/api/v1/payment/create', ct: 'json',
      body: '{"merchant_id":"sandbox_merchant","order_id":"ORD-1042","amount":"1500.00","currency":"BDT","callback_url":"https://shop.test/pay/return"}',
    },
    query: { method: 'POST', path: '/api/v1/payment/status', ct: 'json', body: '{"order_id":"ORD-1042"}' },
    refund: { method: 'POST', path: '/api/v1/payment/refund', ct: 'json', body: '{"order_id":"ORD-1042","amount":"750.00"}' },
    sampleId: 'ORD-1042',
  },
  upay: {
    auth: { mode: 'bearer', header: 'Authorization', value: 'Bearer $UPAY_TOKEN', ttl: 'session' },
    create: {
      method: 'POST', path: '/api/v1/checkout', ct: 'json',
      body: '{"merchant_id":"sandbox_merchant","order_id":"ORD-1042","amount":"1500.00","currency":"BDT","callback_url":"https://shop.test/pay/return"}',
    },
    query: { method: 'POST', path: '/api/v1/transaction/status', ct: 'json', body: '{"order_id":"ORD-1042"}' },
    refund: { method: 'POST', path: '/api/v1/transaction/refund', ct: 'json', body: '{"order_id":"ORD-1042","amount":"750.00"}' },
    sampleId: 'ORD-1042',
  },
  sslcommerz: {
    auth: { mode: 'body', header: null, value: null, ttl: 'none' },
    create: {
      method: 'POST', path: '/gwprocess/v4/api.php', ct: 'form',
      body: 'store_id=$SSL_STORE_ID&store_passwd=$SSL_STORE_PASS&total_amount=1500.00&currency=BDT&tran_id=ORD-1042&success_url=https://shop.test/pay/return&fail_url=https://shop.test/pay/fail&cancel_url=https://shop.test/pay/cancel&cus_name=A+Buyer&cus_email=buyer@example.com&cus_phone=01700000000&product_name=Order+ORD-1042&product_category=general&product_profile=general',
    },
    query: { method: 'GET', path: '/validator/api/validationserverAPI.php?val_id=2612010000000&store_id=$SSL_STORE_ID&store_passwd=$SSL_STORE_PASS&format=json' },
    refund: { method: 'POST', path: '/validator/api/merchantTransIDvalidationAPI.php', ct: 'form', body: 'bank_tran_id=2612010000000&refund_amount=750.00&refund_remarks=customer_request&store_id=$SSL_STORE_ID&store_passwd=$SSL_STORE_PASS&format=json' },
    sampleId: 'ORD-1042',
  },
  aamarpay: {
    auth: { mode: 'body', header: null, value: null, ttl: 'none' },
    create: {
      method: 'POST', path: '/jsonpost.php', ct: 'form',
      body: 'store_id=$AAMARPAY_STORE_ID&signature_key=$AAMARPAY_SIGNATURE&tran_id=ORD-1042&amount=1500.00&currency=BDT&desc=Order+ORD-1042&cus_name=A+Buyer&cus_email=buyer@example.com&success_url=https://shop.test/pay/return&fail_url=https://shop.test/pay/fail&cancel_url=https://shop.test/pay/cancel&type=json',
    },
    query: { method: 'POST', path: '/api/v1/trxcheck/request.php', ct: 'form', body: 'store_id=$AAMARPAY_STORE_ID&signature_key=$AAMARPAY_SIGNATURE&tran_id=ORD-1042&request_type=JSON' },
    refund: { method: 'POST', path: '/api/v1/refund', ct: 'form', body: 'store_id=$AAMARPAY_STORE_ID&signature_key=$AAMARPAY_SIGNATURE&tran_id=ORD-1042&amount=750.00' },
    sampleId: 'ORD-1042',
  },
  shurjopay: {
    auth: {
      mode: 'oauth2', path: '/api/get-token', ct: 'json',
      body: '{"username":"$SHURJOPAY_USER","password":"$SHURJOPAY_PASS"}',
      header: 'Authorization', value: 'Bearer $SHURJOPAY_TOKEN', ttl: 'session',
    },
    create: {
      method: 'POST', path: '/api/secret-pay', ct: 'json',
      body: '{"order_id":"ORD-1042","currency":"BDT","amount":1500.00,"customer_name":"A Buyer","customer_email":"buyer@example.com","callback_url":"https://shop.test/pay/return"}',
    },
    query: { method: 'POST', path: '/api/get-transaction-info', ct: 'json', body: '{"order_id":"ORD-1042"}' },
    refund: { method: 'POST', path: '/api/refund', ct: 'json', body: '{"order_id":"ORD-1042","amount":750.00}' },
    sampleId: 'ORD-1042',
  },
  portwallet: {
    auth: { mode: 'apiKey', headers: ['app-key: $PORTWALLET_APP_KEY', 'app-secret: $PORTWALLET_APP_SECRET'], ttl: 'none' },
    create: {
      method: 'POST', path: '/payment/v1/invoice', ct: 'json',
      body: '{"product_name":"Order ORD-1042","amount":1500.00,"currency":"BDT","order_id":"ORD-1042","redirect_url":"https://shop.test/pay/return","ipn_url":"https://shop.test/webhooks/portwallet"}',
    },
    query: { method: 'GET', path: '/payment/v1/invoice/ORD-1042' },
    refund: { method: 'POST', path: '/payment/v1/refund', ct: 'json', body: '{"order_id":"ORD-1042","amount":750.00}' },
    sampleId: 'ORD-1042',
  },
  'tap-mcash': {
    auth: { mode: 'bearer', header: 'Authorization', value: 'Bearer $TAP_SECRET', ttl: 'none' },
    create: {
      method: 'POST', path: '/v2/charges', ct: 'json',
      body: '{"amount":1500.00,"currency":"BDT","customer":{"first_name":"A","last_name":"Buyer","email":"buyer@example.com"},"source":{"id":"src_all"},"redirect":{"url":"https://shop.test/pay/return"}}',
    },
    query: { method: 'GET', path: '/v2/charges/chg_5521' },
    refund: { method: 'POST', path: '/v2/refunds', ct: 'json', body: '{"charge_id":"chg_5521","amount":750.00,"currency":"BDT"}' },
    sampleId: 'chg_5521',
  },
  stripe: {
    auth: { mode: 'bearer', header: 'Authorization', value: 'Bearer $STRIPE_SECRET', ttl: 'none' },
    create: { method: 'POST', path: '/payment_intents', ct: 'form', body: 'amount=150000&currency=usd&capture_method=manual&automatic_payment_methods[enabled]=true&metadata[order_id]=ORD-1042' },
    capture: { method: 'POST', path: '/payment_intents/{id}/capture', ct: 'form', body: 'amount_to_capture=150000' },
    session: { method: 'POST', path: '/checkout/sessions', ct: 'form', body: 'mode=payment&line_items[0][price]=price_test000000&line_items[0][quantity]=1&success_url=https://shop.test/pay/return&cancel_url=https://shop.test/pay/cancel' },
    query: { method: 'GET', path: '/payment_intents/pi_3Ntest0000000000000000' },
    refund: { method: 'POST', path: '/refunds', ct: 'form', body: 'payment_intent=pi_3Ntest0000000000000000&amount=75000&reason=requested_by_customer' },
    subscription: { method: 'POST', path: '/subscriptions', ct: 'form', body: 'customer=cus_test000000&items[0][price]=price_test000000' },
    mandate: { method: 'POST', path: '/subscriptions', ct: 'form', body: 'customer=cus_test000000&items[0][price]=price_test000000&payment_behavior=default_incomplete' },
    sampleId: 'pi_3Ntest0000000000000000',
  },
  paypal: {
    auth: { mode: 'oauth2', path: '/v1/oauth2/token', ct: 'form', headers: ['Authorization: Basic $PAYPAL_BASIC'], body: 'grant_type=client_credentials', header: 'Authorization', value: 'Bearer $PAYPAL_TOKEN', ttl: '32400s' },
    create: {
      method: 'POST', path: '/v2/checkout/orders', ct: 'json', headers: ['Prefer: return=representation'],
      body: '{"intent":"CAPTURE","purchase_units":[{"reference_id":"ORD-1042","amount":{"currency_code":"USD","value":"1500.00"}}],"application_context":{"return_url":"https://shop.test/pay/return","cancel_url":"https://shop.test/pay/cancel"}}',
    },
    capture: { method: 'POST', path: '/v2/checkout/orders/{id}/capture', ct: 'json', body: '{}' },
    query: { method: 'GET', path: '/v2/checkout/orders/5O190127TN364715T' },
    refund: { method: 'POST', path: '/v2/payments/captures/2GG279541U471931P/refund', ct: 'json', body: '{"amount":{"currency_code":"USD","value":"750.00"}}' },
    sampleId: '5O190127TN364715T',
  },
  payoneer: {
    auth: { mode: 'oauth2', path: '/oauth2/token', ct: 'form', headers: ['Authorization: Basic $PAYONEER_BASIC'], body: 'grant_type=client_credentials&scope=read write', header: 'Authorization', value: 'Bearer $PAYONEER_TOKEN', ttl: '3600s' },
    create: { method: 'POST', path: '/programs/program_test/payments', ct: 'json', body: '{"payments":[{"payee_id":"payee_7781","amount":1500.00,"currency":"USD","payment_date":"2026-12-01","description":"Marketplace payout PAYOUT-2211"}]}' },
    query: { method: 'GET', path: '/programs/program_test/payments/PAYOUT-2211' },
    refund: { method: 'POST', path: '/programs/program_test/payments/PAYOUT-2211/cancel' },
    sampleId: 'PAYOUT-2211',
  },
  adyen: {
    auth: { mode: 'apiKey', header: 'x-API-key', value: '$ADYEN_API_KEY', ttl: 'none' },
    create: {
      method: 'POST', path: '/payments', ct: 'json',
      body: '{"amount":{"value":150000,"currency":"EUR"},"reference":"ORD-1042","paymentMethod":{"type":"scheme","encryptedCardNumber":"test_4111111111111111","encryptedExpiryMonth":"03","encryptedExpiryYear":"2030","encryptedSecurityCode":"737"},"returnUrl":"https://shop.test/pay/return","merchantAccount":"TestMerchant"}',
    },
    capture: { method: 'POST', path: '/payments/{id}/captures', ct: 'json', body: '{"merchantAccount":"TestMerchant","amount":{"value":150000,"currency":"EUR"},"reference":"ORD-1042"}' },
    session: { method: 'POST', path: '/sessions', ct: 'json', body: '{"amount":{"value":150000,"currency":"EUR"},"reference":"ORD-1042","returnUrl":"https://shop.test/pay/return","merchantAccount":"TestMerchant"}' },
    query: { method: 'GET', path: '/payments/PSP123456789' },
    refund: { method: 'POST', path: '/payments/PSP123456789/refunds', ct: 'json', body: '{"amount":{"value":75000,"currency":"EUR"},"reference":"REF-1042"}' },
    sampleId: 'PSP123456789',
  },
  square: {
    auth: { mode: 'bearer', header: 'Authorization', value: 'Bearer $SQUARE_TOKEN', ttl: 'none' },
    create: { method: 'POST', path: '/payments', ct: 'json', body: '{"source_id":"cnon:card-nonce-ok","idempotency_key":"8f14e45f-ceea-467f-a1d0-1c1b2d3e4f50","amount_money":{"amount":150000,"currency":"USD"},"autocomplete":false,"reference_id":"ORD-1042"}' },
    capture: { method: 'POST', path: '/payments/{id}/complete', ct: 'json', body: '{}' },
    query: { method: 'GET', path: '/payments/pay_5521' },
    refund: { method: 'POST', path: '/refunds', ct: 'json', body: '{"idempotency_key":"rf-1042-1","payment_id":"pay_5521","amount_money":{"amount":75000,"currency":"USD"}}' },
    sampleId: 'pay_5521',
  },
  braintree: {
    auth: { mode: 'basic', header: 'Authorization', value: 'Basic $BRAINTREE_AUTH', ttl: 'none' },
    create: {
      method: 'POST', path: '/transactions', ct: 'xml',
      body: '<?xml version="1.0" encoding="UTF-8"?>\n<transaction>\n  <amount>1500.00</amount>\n  <payment-method-nonce>fake-valid-nonce</payment-method-nonce>\n  <options>\n    <submit-for-settlement>false</submit-for-settlement>\n  </options>\n</transaction>',
    },
    capture: { method: 'PUT', path: '/transactions/{id}/submit_for_settlement', ct: 'xml', body: '<?xml version="1.0" encoding="UTF-8"?>\n<transaction>\n  <amount>1500.00</amount>\n</transaction>' },
    query: { method: 'GET', path: '/transactions/txn_5521' },
    refund: { method: 'POST', path: '/transactions/txn_5521/refund', ct: 'xml', body: '<?xml version="1.0" encoding="UTF-8"?>\n<transaction>\n  <amount>750.00</amount>\n</transaction>' },
    sampleId: 'txn_5521',
  },
  'authorize-net': {
    auth: { mode: 'body', header: null, value: null, ttl: 'none' },
    create: {
      method: 'POST', path: '', ct: 'json',
      body: '{"createTransactionRequest":{"merchantAuthentication":{"name":"$AUTHNET_API_LOGIN","transactionKey":"$AUTHNET_TRANSACTION_KEY"},"transactionRequest":{"transactionType":"authCaptureTransaction","amount":1500.00,"payment":{"creditCard":{"cardNumber":"4111111111111111","expirationDate":"2030-12"}},"order":{"invoiceNumber":"ORD-1042"}}}}',
    },
    query: { method: 'POST', path: '', ct: 'json', body: '{"getTransactionDetailsRequest":{"merchantAuthentication":{"name":"$AUTHNET_API_LOGIN","transactionKey":"$AUTHNET_TRANSACTION_KEY"},"transId":"60123456789"}}' },
    refund: { method: 'POST', path: '', ct: 'json', body: '{"createTransactionRequest":{"merchantAuthentication":{"name":"$AUTHNET_API_LOGIN","transactionKey":"$AUTHNET_TRANSACTION_KEY"},"transactionRequest":{"transactionType":"refundTransaction","amount":750.00,"payment":{"creditCard":{"cardNumber":"1111","expirationDate":"XXXX"}},"refTransId":"60123456789"}}}' },
    sampleId: '60123456789',
  },
  'checkout-com': {
    auth: { mode: 'bearer', header: 'Authorization', value: 'Bearer $CHECKOUT_SECRET', ttl: 'none' },
    create: { method: 'POST', path: '/payments', ct: 'json', body: '{"source":{"type":"token","token":"tok_test"},"amount":150000,"currency":"USD","capture":false,"processing_channel_id":"pc_test","reference":"ORD-1042"}' },
    capture: { method: 'POST', path: '/payments/{id}/captures', ct: 'json', body: '{"amount":150000,"reference":"ORD-1042"}' },
    session: { method: 'POST', path: '/hosted-payments', ct: 'json', body: '{"amount":150000,"currency":"USD","reference":"ORD-1042","success_url":"https://shop.test/pay/return","cancel_url":"https://shop.test/pay/cancel","processing_channel_id":"pc_test"}' },
    query: { method: 'GET', path: '/payments/pay_5521' },
    refund: { method: 'POST', path: '/payments/pay_5521/refunds', ct: 'json', body: '{"amount":75000,"reference":"REF-1042"}' },
    sampleId: 'pay_5521',
  },
  razorpay: {
    auth: { mode: 'basic', header: 'Authorization', value: 'Basic $RAZORPAY_BASIC', ttl: 'none' },
    create: { method: 'POST', path: '/orders', ct: 'json', body: '{"amount":150000,"currency":"INR","receipt":"ORD-1042","notes":{"order_id":"ORD-1042"}}' },
    query: { method: 'GET', path: '/payments/pay_5521' },
    refund: { method: 'POST', path: '/payments/pay_5521/refund', ct: 'json', body: '{"amount":75000,"notes":{"reason":"customer_request"}}' },
    capture: { method: 'POST', path: '/payments/pay_5521/capture', ct: 'json', body: '{"amount":150000,"currency":"INR"}' },
    sampleId: 'pay_5521',
  },
  'verifone-2checkout': {
    auth: { mode: 'basic', header: 'Authorization', value: 'Basic $TCO_BASIC', ttl: 'none' },
    create: {
      method: 'POST', path: '/sale', ct: 'json',
      body: '{"sellerId":"sandbox_account","currency":"USD","items":[{"type":"product","name":"Order ORD-1042","quantity":1,"price":{"amount":"1500.00","currency":"USD"},"tangible":false}],"billingDetails":{"firstName":"A","lastName":"Buyer","email":"buyer@example.com","country":{"code":"US"}}}',
    },
    query: { method: 'GET', path: '/sale/sale_5521' },
    refund: { method: 'POST', path: '/sales/sale_5521/refund', ct: 'json', body: '{"amount":"750.00","reason":"Customer request"}' },
    sampleId: 'sale_5521',
  },
  skrill: {
    auth: { mode: 'signature', header: null, value: null, ttl: 'none' },
    create: {
      method: 'POST', path: '/payment.cgi', ct: 'form',
      body: 'pay_to_email=$SKRILL_EMAIL&transaction_id=ORD-1042&amount=1500.00&currency=EUR&status_url=https://shop.test/webhooks/skrill&return_url=https://shop.test/pay/return&prepare_only=1&signature=$SKRILL_SIGNATURE',
    },
    query: { method: 'POST', path: '/query.cgi', ct: 'form', body: 'email=$SKRILL_EMAIL&action=status_trn&trn_id=ORD-1042&md5sig=$SKRILL_SIGNATURE' },
    refund: { method: 'POST', path: '/refund.cgi', ct: 'form', body: 'email=$SKRILL_EMAIL&action=prepare&amount=750.00&currency=EUR&trn_id=ORD-1042&md5sig=$SKRILL_SIGNATURE' },
    sampleId: 'ORD-1042',
  },
  worldpay: {
    auth: { mode: 'bearer', header: 'Authorization', value: 'Bearer $WORLDPAY_TOKEN', ttl: 'none' },
    create: {
      method: 'POST', path: '/payments', ct: 'json',
      body: '{"transactionReference":"ORD-1042","merchant":{"entity":"default"},"instruction":{"value":{"currency":"GBP","amount":150000},"paymentInstrument":{"type":"plain","cardNumber":"4444333322221111","expiryDate":{"month":12,"year":2030},"cardHolderName":"A Buyer","cvc":"123"}}}',
    },
    query: { method: 'GET', path: '/payments/pay_5521' },
    refund: { method: 'POST', path: '/payments/pay_5521/refunds', ct: 'json', body: '{"value":{"currency":"GBP","amount":75000},"reference":"REF-1042"}' },
    sampleId: 'pay_5521',
  },
  paystack: {
    auth: { mode: 'bearer', header: 'Authorization', value: 'Bearer $PAYSTACK_SECRET', ttl: 'none' },
    create: { method: 'POST', path: '/transaction/initialize', ct: 'json', body: '{"email":"buyer@example.com","amount":150000,"currency":"NGN","reference":"ORD-1042","callback_url":"https://shop.test/pay/return"}' },
    query: { method: 'GET', path: '/transaction/verify/ORD-1042' },
    refund: { method: 'POST', path: '/refund', ct: 'json', body: '{"transaction":"5521","amount":75000}' },
    sampleId: '5521',
  },
  flutterwave: {
    auth: { mode: 'bearer', header: 'Authorization', value: 'Bearer $FLW_SECRET', ttl: 'none' },
    create: { method: 'POST', path: '/payments', ct: 'json', body: '{"tx_ref":"ORD-1042","amount":"1500.00","currency":"NGN","redirect_url":"https://shop.test/pay/return","customer":{"email":"buyer@example.com","name":"A Buyer"},"customizations":{"title":"Example Store"}}' },
    query: { method: 'GET', path: '/transactions/5521/verify' },
    refund: { method: 'POST', path: '/transactions/5521/refund', ct: 'json', body: '{"amount":"750.00"}' },
    sampleId: '5521',
  },
  klarna: {
    auth: { mode: 'basic', header: 'Authorization', value: 'Basic $KLARNA_BASIC', ttl: 'none' },
    create: { method: 'POST', path: '/payments/v1/payments', ct: 'json', body: '{"purchase_country":"SE","purchase_currency":"EUR","locale":"en-GB","order_amount":150000,"order_lines":[{"name":"Order ORD-1042","quantity":1,"unit_price":150000,"total_amount":150000}]}' },
    query: { method: 'GET', path: '/payments/v1/payments/pay_5521' },
    refund: { method: 'POST', path: '/ordermanagement/v1/orders/pay_5521/refunds', ct: 'json', body: '{"refunded_amount":75000}' },
    sampleId: 'pay_5521',
  },
  payments: {
    auth: { mode: 'bearer', header: 'Authorization', value: 'Bearer $PSP_TOKEN', ttl: 'none' },
    create: { method: 'POST', path: '/payments', ct: 'json', body: '{"amount":150000,"currency":"USD","reference":"ORD-1042","capture":true,"return_url":"https://shop.test/pay/return"}' },
    capture: { method: 'POST', path: '/payments/{id}/capture', ct: 'json', body: '{"amount":150000,"final":true}' },
    session: { method: 'POST', path: '/checkout/sessions', ct: 'json', body: '{"amount":150000,"currency":"USD","reference":"ORD-1042","success_url":"https://shop.test/pay/return","cancel_url":"https://shop.test/pay/cancel"}' },
    mandate: { method: 'POST', path: '/mandates', ct: 'json', body: '{"customer":"cus_91","mandate":"mandate_91","amount":150000}' },
    payout: { method: 'POST', path: '/transfers', ct: 'json', body: '{"amount":150000,"currency":"USD","destination":"acct_7781","reference":"PAYOUT-2211"}' },
    dispute: { method: 'POST', path: '/disputes/{id}/evidence', ct: 'json', body: '{"evidence":{"delivery_date":"2026-11-28","tracking":"BD-99120","policy_url":"https://shop.test/refunds"}}' },
    query: { method: 'GET', path: '/payments/pay_5521' },
    refund: { method: 'POST', path: '/payments/pay_5521/refunds', ct: 'json', body: '{"amount":75000,"reason":"customer_request"}' },
    sampleId: 'pay_5521',
  },
  'payment-integration': {
    auth: { mode: 'bearer', header: 'Authorization', value: 'Bearer $ROUTER_TOKEN', ttl: 'none' },
    create: { method: 'POST', path: '/payments', ct: 'json', body: '{"provider":"stripe","amount":150000,"currency":"USD","reference":"ORD-1042","return_url":"https://shop.test/pay/return"}' },
    capture: { method: 'POST', path: '/payments/{id}/capture', ct: 'json', body: '{"amount":150000,"final":true}' },
    session: { method: 'POST', path: '/checkout/sessions', ct: 'json', body: '{"amount":150000,"currency":"USD","reference":"ORD-1042","success_url":"https://shop.test/pay/return","cancel_url":"https://shop.test/pay/cancel"}' },
    mandate: { method: 'POST', path: '/mandates', ct: 'json', body: '{"customer":"cus_91","mandate":"mandate_91","amount":150000}' },
    payout: { method: 'POST', path: '/transfers', ct: 'json', body: '{"amount":150000,"currency":"USD","destination":"acct_7781","reference":"PAYOUT-2211"}' },
    dispute: { method: 'POST', path: '/disputes/{id}/evidence', ct: 'json', body: '{"evidence":{"delivery_date":"2026-11-28","tracking":"BD-99120","policy_url":"https://shop.test/refunds"}}' },
    query: { method: 'GET', path: '/payments/pay_5521' },
    refund: { method: 'POST', path: '/payments/pay_5521/refunds', ct: 'json', body: '{"amount":75000,"reason":"customer_request"}' },
    sampleId: 'pay_5521',
  },
};

// --- shared helpers ------------------------------------------------------
function q(v) { return JSON.stringify(v); }
function sqlq(v) { return "'" + String(v).replace(/'/g, "''") + "'"; }

function ctName(ct) {
  if (ct === 'form') return 'application/x-www-form-urlencoded';
  if (ct === 'xml') return 'application/xml';
  return 'application/json';
}

function fillPath(path, c) {
  if (!path) return '';
  return String(path)
    .split('{id}').join(c.id)
    .split('{reference}').join('ORD-1042')
    .split('{account}').join(c.p.merchant || 'sandbox_account')
    .split('{merchant_id}').join(c.p.merchant || 'sandbox_merchant');
}

function baseOf(p) {
  let base = p.base || 'https://api.example-psp.test';
  base = base.split('{account}').join(p.merchant || 'sandbox_account');
  base = base.split('{merchant_id}').join(p.merchant || 'sandbox_merchant');
  return base;
}

function authHeaderList(c) {
  const a = c.f.auth;
  if (a) {
    if (a.header && a.value) return [a.header + ': ' + a.value].concat(a.extras || []);
    if (a.headers) return a.headers.slice();
    return a.extras || [];
  }
  if (c.p.omitAuth || !c.p.auth || c.p.auth === 'N/A') return [];
  return [(c.p.authHeader || 'Authorization') + ': ' + c.p.auth];
}

function authLine(c) {
  return authHeaderList(c).join('\n');
}

function headerKey(line) {
  const i = line.indexOf(':');
  return i < 0 ? line.trim().toLowerCase() : line.slice(0, i).trim().toLowerCase();
}

function mergeHeaders(list) {
  const out = [];
  const seen = new Set();
  for (const h of list) {
    if (!h) continue;
    const k = headerKey(h);
    if (seen.has(k)) {
      const i = out.findIndex((x) => headerKey(x) === k);
      out[i] = h;
    } else {
      seen.add(k);
      out.push(h);
    }
  }
  return out;
}

function curl(method, url, headers, body) {
  let s = 'curl -X ' + method + ' "' + url + '"';
  for (const h of mergeHeaders(headers)) s += ' \\\n  -H "' + h + '"';
  if (body != null && body !== '') s += " \\\n  -d '" + body + "'";
  return s;
}

function call(c, spec, opts) {
  const o = opts || {};
  const headers = [];
  if (o.auth !== false) headers.push.apply(headers, authHeaderList(c));
  if (spec.headers) headers.push.apply(headers, spec.headers);
  if (spec.body != null && spec.ct) headers.push('Content-Type: ' + ctName(spec.ct));
  if (o.headers) headers.push.apply(headers, o.headers);
  const url = c.base + fillPath(spec.path || '', c);
  return curl(spec.method || 'POST', url, headers, spec.body);
}

function fieldsOf(body) {
  if (!body) return ['amount', 'currency', 'reference'];
  const s = String(body).trim();
  if (s.charAt(0) === '{') {
    try {
      return Object.keys(JSON.parse(s));
    } catch (e) {
      return ['amount', 'currency', 'reference'];
    }
  }
  if (s.charAt(0) === '<') return ['amount', 'payment-method-nonce', 'options'];
  return s.split('&').map((x) => x.split('=')[0]).slice(0, 8);
}

function makeCtx(concept, p) {
  const key = p.key || p.__key || '';
  const f = FACTS[key] || {};
  const base = baseOf(p);
  const amount = p.amountExample || 150000;
  return {
    tag: '',
    concept: concept || (p.name || 'payment step'),
    p: p,
    f: f,
    base: base,
    cur: p.currency || 'USD',
    amount: amount,
    amountStr: (amount / 100).toFixed(2),
    id: f.sampleId || (p.merchant || 'pay_5521'),
    subject: p.subject || p.name || 'the provider',
    key: key,
  };
}

// Providers whose create call really does return a hosted page or redirect.
const HOSTED_CREATE = new Set([
  'bkash', 'nagad', 'rocket-dbbl', 'upay', 'sslcommerz', 'aamarpay',
  'shurjopay', 'portwallet', 'tap-mcash', 'paypal', 'paystack', 'flutterwave',
  'skrill',
]);

function specFor(c, kind) {
  const p = c.p;
  const f = c.f;
  if (f[kind]) return f[kind];
  if (kind === 'session' && f.create && HOSTED_CREATE.has(c.key)) return f.create;
  if (kind === 'capture' || kind === 'mandate' || kind === 'payout' || kind === 'dispute') return null;
  const def = {
    create: { method: 'POST', path: p.createPath || '/payments', ct: 'json', body: '{"amount":' + c.amount + ',"currency":"' + c.cur + '","reference":"ORD-1042","return_url":"https://shop.test/pay/return"}' },
    capture: { method: 'POST', path: p.capturePath || '/payments/{id}/capture', ct: 'json', body: '{"amount":' + c.amount + ',"final":true}' },
    query: { method: 'GET', path: p.queryPath || '/payments/{id}' },
    refund: { method: 'POST', path: p.refundPath || '/payments/{id}/refunds', ct: 'json', body: '{"amount":' + Math.round(c.amount / 2) + ',"reason":"customer_request"}' },
    session: { method: 'POST', path: p.sessionPath || '/checkout/sessions', ct: 'json', body: '{"amount":' + c.amount + ',"currency":"' + c.cur + '","reference":"ORD-1042","success_url":"https://shop.test/pay/return","cancel_url":"https://shop.test/pay/cancel"}' },
    mandate: { method: 'POST', path: p.mandatePath || '/mandates', ct: 'json', body: '{"customer":"cus_91","mandate":"mandate_91","amount":' + c.amount + '}' },
    payout: { method: 'POST', path: p.payoutPath || '/transfers', ct: 'json', body: '{"amount":' + c.amount + ',"currency":"' + c.cur + '","destination":"acct_7781","reference":"PAYOUT-2211"}' },
    dispute: { method: 'POST', path: p.disputePath || '/disputes/{id}/evidence', ct: 'json', body: '{"evidence":{"delivery_date":"2026-11-28","tracking":"BD-99120","policy_url":"https://shop.test/refunds"}}' },
  };
  return def[kind] || def.create;
}

// Webhook signature header per provider, used only to label a sample.
const SIG = {
  stripe: 'Stripe-Signature',
  paypal: 'PAYPAL-TRANSMIT-SIG',
  adyen: 'Adyen-HmacSignature',
  square: 'x-square-hmacsha256-signature',
  'authorize-net': 'X-ANET-Signature',
  'checkout-com': 'Cko-Signature',
  razorpay: 'X-Razorpay-Signature',
  paystack: 'x-paystack-signature',
  flutterwave: 'verif-hash',
  klarna: 'Klarna-Signature',
  worldpay: 'Event-Signature',
  payoneer: 'X-Payoneer-Signature',
};

function authCore(c) {
  const a = c.f.auth;
  if (!a) {
    return {
      setup: '# ' + c.concept + ' (' + c.subject + ')\n# no machine credential is issued for this step; access is granted in the provider dashboard',
      failure: 'SELECT actor, action, at\nFROM audit_log\nWHERE action = \'credential_change\'\nORDER BY at DESC;',
    };
  }
  if (a.mode === 'oauth2' || a.mode === 'id_token') {
    const spec = { method: 'POST', path: a.path, ct: a.ct || 'form', headers: a.headers || [], body: a.body };
    return {
      setup: call(c, spec, { auth: false }),
      failure: [
        '// refresh once, then retry once',
        'async function withAuth(fn) {',
        '  let res = await fn(await token());',
        '  if (res.status === 401) {',
        '    cached = null;',
        '    res = await fn(await token());',
        '  }',
        '  return res;',
        '}',
      ].join('\n'),
    };
  }
  if (a.mode === 'body') {
    return {
      setup: call(c, specFor(c, 'create'), { auth: false }),
      failure: '// credentials travel in the body: a rejection here is the wrong account or key, not a missing header',
    };
  }
  if (a.mode === 'signature') {
    return {
      setup: [
        '# ' + c.concept + ' (' + c.subject + ')',
        '# sign the request; this provider uses no bearer token',
        'SKRILL_SIGNATURE=$(printf "%s" "$SKRILL_EMAIL$SKRILL_SECRET" | md5sum | cut -d" " -f1)',
        '',
        call(c, specFor(c, 'create'), { auth: false }),
      ].join('\n'),
      failure: '// a rejected signature means the field order or the shared secret changed',
    };
  }
  return {
    setup: call(c, specFor(c, a.mode === 'apiKey' ? 'create' : 'query')),
    failure: '// a static credential has no refresh: a 401 means the key is wrong or revoked',
  };
}

function core(tag, c) {
  if (c.p.kind === 'woo') return wooCore(tag, c);
  if (c.p.kind === 'concept') return offlineCore(tag, c);
  const amount = c.amount;
  switch (tag) {
    case 'auth':
      return authCore(c);
    case 'market':
      return {
        setup: '# capability matrix for ' + c.subject + '\nmethod      currency  refund  recurring  settlement\ncard        ' + c.cur + '       yes     yes        2 days\nwallet      ' + c.cur + '       yes     no         1 day\nbank        ' + c.cur + '       manual  no         1 day',
        failure: 'SELECT method, COUNT(*) AS attempts, AVG(amount_minor) AS aov\nFROM payment_attempt\nWHERE created_at > now() - interval \'30 days\'\nGROUP BY method ORDER BY attempts DESC;',
      };
    case 'onboard':
      return {
        setup: 'merchant onboarding package\n  legal_name: Example Commerce Ltd\n  entity:     private_limited\n  bank:       settlement account, same legal name\n  website:    https://shop.test (terms + refund policy)\n  provider:   ' + c.subject,
        failure: 'SELECT step, status, updated_at\nFROM onboarding_step\nWHERE provider = ' + sqlq(c.subject) + '\nORDER BY updated_at DESC;',
      };
    case 'env':
      return {
        setup: 'PSP_ENV=sandbox\nPSP_BASE=' + c.base + '\nPSP_MERCHANT=' + (c.p.merchant || 'sandbox_merchant') + '\n# production refuses to boot when PSP_ENV=sandbox',
        failure: 'if (process.env.NODE_ENV === "production" && cfg.env !== "production") {\n  throw new Error("refusing to start: sandbox credentials in production");\n}',
      };
    case 'create':
      return {
        setup: call(c, specFor(c, 'create')),
        failure: 'SELECT merchant_ref, COUNT(*) AS attempts\nFROM payment\nWHERE merchant_ref = \'ORD-1042\'\nGROUP BY merchant_ref\nHAVING COUNT(*) > 1;',
      };
    case 'authorize': {
      const capture = specFor(c, 'capture');
      const stateMap = 'switch (providerStatus) {\n  case "authorized": return "authorised";\n  case "captured": return "captured";\n  case "voided": return "voided";\n  case "expired": return "expired";\n  default: return "pending";\n}';
      if (!capture) {
        return {
          setup: '# ' + c.subject + ' captures at create; there is no separate capture call\n# keep the provider result and the local state aligned\n' + c.base + ' -> create -> ' + c.cur + ' ' + c.amountStr,
          failure: stateMap,
        };
      }
      return { setup: call(c, capture), failure: stateMap };
    }
    case 'hosted': {
      const hosted = specFor(c, 'session');
      if (!hosted) {
        return {
          setup: '# ' + c.subject + ' has no hosted page in this API profile\n# use a dashboard payment link or collect with the direct API',
          failure: '// the return trip is a hint, not proof\nconst ref = req.query.ref;\nconst local = await orders.findByReference(ref);\nif (!local) return res.status(404).end();\nconst remote = await psp.getPayment(local.providerId);\nawait orders.applyProviderState(local.id, remote.status);',
        };
      }
      return {
        setup: call(c, hosted),
        failure: '// the return trip is a hint, not proof\nconst ref = req.query.ref;\nconst local = await orders.findByReference(ref);\nif (!local) return res.status(404).end();\nconst remote = await psp.getPayment(local.providerId);\nawait orders.applyProviderState(local.id, remote.status);',
      };
    }
    case 'direct':
      return {
        setup: '// collect with provider-hosted fields, then send only the token\nconst token = await provider.createToken(cardElement);\nawait api.post("' + c.base + fillPath(specFor(c, 'create').path, c) + '", {\n  token: token.id,\n  amount: amountMinor,\n  currency: "' + c.cur + '",\n});',
        failure: '# a PAN in the log is a breach; grep the pipeline, not only the source\nrg -n \'\\b(?:4[0-9]{12}|5[1-5][0-9]{14})\\b\' logs/',
      };
    case 'client':
      return {
        setup: '// the publishable value is public by design; the secret stays on the server\nconst checkout = ProviderSDK.init({ key: window.__PSP_PUBLIC_KEY });\nawait checkout.redirectToCheckout({ sessionId: sessionId });',
        failure: '# open the built bundle and look for a secret\nrg -n \'sk_(live|test)_|secret|private_key\' dist/',
      };
    case 'return':
      return {
        setup: 'GET /pay/return?ref=ORD-1042\n\n# read only the reference; ask the provider for the state\n' + call(c, specFor(c, 'query')),
        failure: '// never trust status, amount or currency from the query string\nconst ref = req.query.ref;\nconst local = await orders.findByReference(ref);\nif (!local) return res.status(404).end();\nconst remote = await psp.getPayment(local.providerId);\nawait orders.applyProviderState(local.id, remote.status);',
      };
    case 'webhook': {
      if (c.key === 'braintree') {
        return {
          setup: 'POST /webhooks/braintree\nContent-Type: application/x-www-form-urlencoded\n\nbt_signature=...&bt_payload=...\n# Braintree posts form fields, not a signature header',
          failure: 'const { bt_signature: sig, bt_payload: payload } = req.body;\nconst note = gateway.webhookNotification.parse(sig, payload);\nif (note.kind !== "transaction_settled") return res.status(202).end();\nawait orders.markPaid(note.transaction.id, note.transaction.orderId);\nres.status(200).end();',
        };
      }
      if (c.key === 'skrill') {
        return {
          setup: 'POST /webhooks/skrill\nContent-Type: application/x-www-form-urlencoded\n\ntransaction_id=ORD-1042&status=2&amount=1500.00&currency=EUR&md5sig=...\n# Skrill signs the callback fields, not the HTTP headers',
          failure: 'const expected = md5([req.body.transaction_id, req.body.status, req.body.amount, req.body.currency, process.env.SKRILL_SECRET].join(""));\nif (!timingSafeEqual(expected, req.body.md5sig)) return res.status(401).end();\nawait orders.markPaid(req.body.transaction_id, req.body.status);\nres.status(200).end();',
        };
      }
      const sig = SIG[c.key];
      if (!sig) {
        return {
          setup: 'POST /webhooks/' + (c.key || 'psp') + '\nContent-Type: application/json\n\n{"id":"evt_8841","type":"payment.completed","data":{"id":"' + c.id + '","reference":"ORD-1042"}}\n// no signature header: this provider is verified by a status query',
          failure: 'const remote = await psp.getPayment(event.data.id);\nif (remote.status !== "completed" && remote.status !== "succeeded") {\n  return res.status(202).end(); // wait for the provider\n}\nawait orders.markPaid(event.data.reference, remote.id);\nres.status(200).end();',
        };
      }
      return {
        setup: 'POST /webhooks/' + (c.key || 'psp') + '\nContent-Type: application/json\n' + sig + ': t=1764547200,v1=5f2c...\n\n{"id":"evt_8841","type":"payment.succeeded","data":{"id":"' + c.id + '","amount":' + amount + '}}',
        failure: 'const raw = req.rawBody; // bytes, before JSON.parse\nif (!verify(raw, req.headers["' + sig.toLowerCase() + '"], process.env.PSP_WEBHOOK_SECRET)) {\n  return res.status(401).end();\n}\nconst event = JSON.parse(raw);\nawait queue.push({ id: event.id, payload: event }); // dedupe by id\nres.status(200).end();',
      };
    }
    case 'status':
      return {
        setup: call(c, specFor(c, 'query')),
        failure: 'SELECT id, provider_id, merchant_ref\nFROM payment\nWHERE state = \'pending\'\n  AND created_at < now() - interval \'15 minutes\';',
      };
    case 'reconcile':
      return {
        setup: '-- settlement file row\n-- txn_id, merchant_ref, gross, fee, net, settled_at\nSELECT merchant_ref, provider_id, amount_minor\nFROM payment\nWHERE provider_id = ANY($1);',
        failure: 'SELECT p.merchant_ref, p.amount_minor, s.gross_minor\nFROM payment p\nFULL OUTER JOIN settlement_row s USING (provider_id)\nWHERE p.provider_id IS NULL OR s.provider_id IS NULL\n   OR p.amount_minor <> s.gross_minor;',
      };
    case 'refund':
      return {
        setup: call(c, specFor(c, 'refund')),
        failure: 'SELECT provider_id, SUM(amount_minor) AS refunded\nFROM refund\nWHERE payment_id = $1 AND state = \'succeeded\'\nGROUP BY provider_id;\n-- refuse when refunded + new_refund > captured',
      };
    case 'settle':
      return {
        setup: '-- one batch, three ledger rows\nINSERT INTO ledger (payment_id, kind, amount_minor) VALUES\n  ($1, \'gross\', ' + amount + '),\n  ($1, \'fee\',   -4500),\n  ($1, \'net\',   ' + (amount - 4500) + ');',
        failure: 'SELECT batch_id, SUM(gross_minor), SUM(fee_minor), SUM(net_minor)\nFROM ledger\nWHERE settled_at::date = CURRENT_DATE\nGROUP BY batch_id;',
      };
    case 'idem':
      return {
        setup: '-- claim the key before calling the provider\nINSERT INTO idempotency_key (key, merchant_id, body_hash, state)\nVALUES ($1, $2, $3, \'in_progress\')\nON CONFLICT (key, merchant_id) DO NOTHING\nRETURNING key, state;',
        failure: 'UPDATE idempotency_key\nSET response_body = $2, status = $3\nWHERE key = $1 AND merchant_id = $4\nRETURNING response_body;',
      };
    case 'errors':
      return {
        setup: '{\n  "error": {\n    "code": "insufficient_funds",\n    "message": "The instrument has insufficient funds.",\n    "decline_code": "51",\n    "retryable": false\n  }\n}',
        failure: 'const MAP = {\n  insufficient_funds: { msg: "Your bank declined the payment.", retry: false },\n  processing_error:   { msg: "The provider had a problem. Try again.", retry: true },\n  expired_card:       { msg: "That card has expired.", retry: false },\n};\nconst m = MAP[code] || { msg: "Payment failed.", retry: false };',
      };
    case 'recurring': {
      const mandate = specFor(c, 'mandate');
      if (!mandate) {
        return {
          setup: '-- ' + c.subject + ' has no mandate object in this profile\nINSERT INTO billing_mandate (customer_id, provider, period, amount_minor, state)\nVALUES ($1, ' + sqlq(c.key || 'psp') + ', \'month\', 150000, \'active\')\nON CONFLICT (customer_id, provider) DO NOTHING;',
          failure: '-- one charge per billing period, enforced by the key\nINSERT INTO charge (mandate_id, period, idempotency_key, amount_minor)\nVALUES ($1, $2, $3, $4)\nON CONFLICT (mandate_id, period) DO NOTHING;',
        };
      }
      return {
        setup: call(c, mandate),
        failure: '-- one charge per billing period, enforced by the key\nINSERT INTO charge (mandate_id, period, idempotency_key, amount_minor)\nVALUES ($1, $2, $3, $4)\nON CONFLICT (mandate_id, period) DO NOTHING;',
      };
    }
    case 'payout': {
      const payout = specFor(c, 'payout');
      if (!payout) {
        return {
          setup: '-- ' + c.subject + ': build the batch, then send it once\nINSERT INTO payout_batch (beneficiary_id, reference, amount_minor, state)\nSELECT beneficiary_id, \'PAYOUT-2211\', SUM(amount_minor), \'queued\'\nFROM delivery_earning\nWHERE state = \'earned\'\nGROUP BY beneficiary_id;',
          failure: 'SELECT reference, COUNT(*) AS n\nFROM transfer\nGROUP BY reference\nHAVING COUNT(*) > 1;\n-- any row here is a duplicate payout incident',
        };
      }
      return {
        setup: call(c, payout),
        failure: 'SELECT reference, COUNT(*) AS n\nFROM transfer\nGROUP BY reference\nHAVING COUNT(*) > 1;\n-- any row here is a duplicate payout incident',
      };
    }
    case 'security':
      return {
        setup: '# secrets live in the secret manager, never in the repo\naws secretsmanager get-secret-value \\\n  --secret-id prod/psp/' + (c.key || 'merchant') + ' \\\n  --query SecretString --output text',
        failure: '// a leak is about who read the secret, not only who used it\nSELECT principal, secret_name, action, at\nFROM secret_access_log\nWHERE secret_name LIKE \'prod/psp/%\'\n  AND at > now() - interval \'24 hours\'\nORDER BY at DESC;',
      };
    case 'testing':
      return {
        setup: '# sandbox only\nPSP_BASE=' + c.base + '\nPSP_MERCHANT=' + (c.p.merchant || 'sandbox_merchant') + '\nPSP_MODE=sandbox',
        failure: 'it("maps a decline without retrying", async () => {\n  const res = await handler({ code: "insufficient_funds" });\n  expect(res.retry).toBe(false);\n  expect(res.state).toBe("failed");\n});',
      };
    case 'golive':
      return {
        setup: 'go-live checklist\n  [ ] production credentials rotated\n  [ ] webhook URL reachable over HTTPS\n  [ ] refund path exercised\n  [ ] settlement account verified\n  [ ] support runbook linked',
        failure: 'SELECT state, COUNT(*)\nFROM payment\nWHERE created_at > now() - interval \'1 hour\'\nGROUP BY state;',
      };
    case 'ops':
      return {
        setup: 'rate(success[5m]) by (provider)\n  /\nrate(attempt[5m]) by (provider)',
        failure: 'alert: PaymentSuccessRateDrop\n  expr: success_ratio < 0.92\n  for: 10m\n  annotations:\n    runbook: https://wiki.internal/runbooks/psp',
      };
    case 'currency':
      return {
        setup: '{\n  "amount": ' + amount + ',\n  "currency": "' + c.cur + '",\n  "presentment_currency": "' + c.cur + '",\n  "settlement_currency": "USD"\n}',
        failure: '// JPY has zero decimal places: 1500 means 1500 yen, not 15.00\nconst minor = new Intl.NumberFormat("en", {\n  minimumFractionDigits: 0,\n  maximumFractionDigits: 0,\n}).format(amount);',
      };
    case 'limits':
      return {
        setup: 'limits:\n  per_transaction: { min: 1, max: ' + amount + ' }\n  daily: 50000000\n  currency: ' + c.cur,
        failure: 'if (amountMinor < limits.min || amountMinor > limits.max) {\n  return decline("amount_out_of_range", { retry: false });\n}',
      };
    case 'dispute': {
      const dispute = specFor(c, 'dispute');
      if (!dispute) {
        return {
          setup: '{\n  "provider": ' + q(c.subject) + ',\n  "reference": "ORD-1042",\n  "evidence": {\n    "delivery_date": "2026-11-28",\n    "tracking": "BD-99120",\n    "customer_ip": "203.0.113.24"\n  }\n}',
          failure: '-- deadline first, always\nSELECT id, due_at, now() AS checked_at,\n       due_at - now() AS remaining\nFROM dispute\nWHERE state = \'needs_response\'\nORDER BY due_at ASC;',
        };
      }
      return {
        setup: call(c, dispute),
        failure: '-- deadline first, always\nSELECT id, due_at, now() AS checked_at,\n       due_at - now() AS remaining\nFROM dispute\nWHERE state = \'needs_response\'\nORDER BY due_at ASC;',
      };
    }
    case 'support':
      return {
        setup: 'GET /admin/payments/ORD-1042\n  state: pending\n  provider: ' + c.subject + '\n  last_event: payment.pending @ 2026-12-01T09:14:02Z',
        failure: 'SELECT actor, action, at\nFROM audit_log\nWHERE payment_id = $1\nORDER BY at DESC;',
      };
    case 'docs':
      return {
        setup: 'api_version: ' + (c.p.version || '2026-12-01') + '\nbase_url: ' + c.base + '\ndocs_read: 2026-12-01\ndeprecation_watch: changelog + status page',
        failure: 'grep -n "deprecated" CHANGELOG.md | head -20',
      };
    default:
      return {
        setup: '# ' + c.concept + ' (' + c.subject + ')\n# no sample is defined for this step',
        failure: 'SELECT 1;',
      };
  }
}

// --- lens-aware emission -------------------------------------------------
// Each chapter has five lens sections (contract, implementation, load,
// diagnosis, production). They must not repeat the same two blocks: the
// audit counts a chapter as defective when any block appears twice inside it.
function lines(a) { return a.join('\n'); }
function pair(setup, failure) { return { setup: setup, failure: failure }; }

const OP_KIND = {
  auth: 'auth', create: 'create', authorize: 'capture', hosted: 'session',
  direct: 'create', client: 'session', return: 'query', webhook: 'webhook',
  status: 'query', reconcile: 'reconcile', refund: 'refund', settle: 'settle',
  idem: 'idem', errors: 'errors', recurring: 'mandate', payout: 'payout',
  security: 'security', testing: 'create', golive: 'create', ops: 'query',
  currency: 'create', limits: 'create', dispute: 'dispute', support: 'query',
  docs: 'query', market: 'create', onboard: 'create', env: 'create',
};
function opKind(tag) { return OP_KIND[tag] || 'create'; }

function authPair(c) {
  const list = authHeaderList(c);
  if (!list.length) return null;
  const i = list[0].indexOf(':');
  if (i < 0) return null;
  return { key: list[0].slice(0, i).trim(), val: list[0].slice(i + 1).trim() };
}

function jsHeader(c) {
  const h = authPair(c);
  if (!h) return '';
  const m = /^(.*?)\$([A-Z0-9_]+)$/.exec(h.val);
  if (m) return '        ' + JSON.stringify(h.key) + ': ' + JSON.stringify(m[1]) + ' + process.env.' + m[2] + ',';
  return '        ' + JSON.stringify(h.key) + ': ' + JSON.stringify(h.val) + ',';
}

function fieldType(f) {
  return /amount|value|total|price|fee|quantity/i.test(f) ? 'number' : 'string';
}
function typeName(tag) {
  return tag.charAt(0).toUpperCase() + tag.slice(1) + 'Request';
}

function paymentContract(tag, c) {
  if (tag === 'auth') {
    const a = c.f.auth;
    if (!a) {
      return pair(lines([
        '# credential model: dashboard-issued',
        '# no machine token is needed for this step',
      ]), '// no machine credential to validate');
    }
    if (a.mode === 'oauth2' || a.mode === 'id_token') {
      const ttl = parseInt(String(a.ttl || ''), 10);
      return pair(lines([
        'type Credential = {',
        '  header: ' + JSON.stringify(a.header || 'Authorization') + ';',
        '  scheme: ' + JSON.stringify(a.mode === 'id_token' ? 'id_token' : 'Bearer') + ';',
        '  ttlSeconds: ' + (Number.isFinite(ttl) ? ttl : 3600) + ';',
        '  refresh: ' + JSON.stringify('POST ' + a.path) + ';',
        '};',
      ]), lines([
        'if (!token || token.expiresAt - Date.now() < 60_000) {',
        '  throw new Error("token expired; refresh before the call");',
        '}',
      ]));
    }
    return pair(lines([
      'type Credential = {',
      '  location: ' + JSON.stringify(a.mode) + ';',
      '  header: ' + JSON.stringify(a.header || 'request') + ';',
      '  value: ' + JSON.stringify(a.value || a.mode) + ';',
      '};',
    ]), '// this credential does not refresh; rotate it in the dashboard');
  }
  const spec = specFor(c, opKind(tag));
  if (!spec) {
    return pair(lines([
      '// ' + c.subject + ' has no separate ' + tag + ' endpoint in this profile',
      'type ' + typeName(tag) + 'Record = {',
      '  reference: string;',
      '  state: string;',
      '  recordedAt: string;',
      '};',
    ]), lines([
      'if (!input.reference || !input.state) {',
      '  throw new ValidationError("' + tag + ' needs a reference and a recorded state");',
      '}',
    ]));
  }
  if (spec.method === 'GET' || !spec.body) {
    const path = fillPath(spec.path || '', c);
    return pair(lines([
      '// ' + spec.method + ' ' + path + ' — path contract',
      'type ' + typeName(tag) + ' = {',
      '  id: string;',
      '};',
    ]), lines([
      'if (!/^[A-Za-z0-9_-]{3,64}$/.test(params.id)) {',
      '  throw new ValidationError("invalid provider id");',
      '}',
    ]));
  }
  const fields = fieldsOf(spec.body).slice(0, 6);
  const body = fields.map((f) => '  ' + f + ': ' + fieldType(f) + ';').join('\n');
  return pair(lines([
    '// ' + spec.method + ' ' + fillPath(spec.path || '', c) + ' — request contract',
    'type ' + typeName(tag) + ' = {',
    body,
    '};',
  ]), lines([
    'if (!Number.isInteger(body.amount) || body.amount <= 0) {',
    '  throw new ValidationError("amount must be a positive integer in minor units");',
    '}',
  ]));
}

function paymentLoad(tag, c) {
  return pair(lines([
    '-- ' + c.key + ' ' + tag + ': persist once, then let a worker send it',
    'INSERT INTO payment_outbox (idempotency_key, provider, operation, payload, state)',
    'VALUES ($1, ' + sqlq(c.key || 'psp') + ', ' + sqlq(tag) + ', $2, \'queued\')',
    'ON CONFLICT (idempotency_key) DO NOTHING',
    'RETURNING id, state;',
  ]), lines([
    'SELECT provider, operation, COUNT(*) AS queued, max(now() - created_at) AS oldest',
    'FROM payment_outbox',
    "WHERE state IN ('queued', 'sending')",
    'GROUP BY provider, operation',
    'HAVING COUNT(*) > 100 OR max(now() - created_at) > interval \'5 minutes\';',
  ]));
}

function paymentDiag(tag, c) {
  const checks = {
    refund: lines([
      'SELECT p.id, p.captured_minor, COALESCE(SUM(r.amount_minor), 0) AS refunded',
      'FROM payment p',
      'LEFT JOIN refund r ON r.payment_id = p.id',
      'GROUP BY p.id, p.captured_minor',
      'HAVING COALESCE(SUM(r.amount_minor), 0) > p.captured_minor;',
    ]),
    settle: lines([
      'SELECT batch_id, gross_minor, fee_minor, net_minor',
      'FROM settlement_batch',
      'WHERE gross_minor - fee_minor <> net_minor;',
    ]),
    reconcile: lines([
      'SELECT s.provider_id, s.gross_minor,',
      '       p.amount_minor AS local_amount,',
      '       s.gross_minor - p.amount_minor AS delta_minor',
      'FROM settlement_row s',
      'LEFT JOIN payment p USING (provider_id)',
      'WHERE p.id IS NULL OR p.amount_minor <> s.gross_minor;',
    ]),
    webhook: lines([
      'SELECT id, type, received_at',
      'FROM webhook_event',
      'WHERE signature_ok = false',
      'ORDER BY received_at DESC;',
    ]),
    idem: lines([
      'SELECT key, COUNT(DISTINCT body_hash) AS bodies',
      'FROM idempotency_key',
      'GROUP BY key',
      'HAVING COUNT(DISTINCT body_hash) > 1;',
    ]),
    dispute: lines([
      'SELECT id, due_at, now() AS checked_at, due_at - now() AS remaining',
      'FROM dispute',
      'WHERE state = \'needs_response\'',
      'ORDER BY due_at ASC;',
    ]),
  };
  return pair(lines([
    '-- evidence: provider view, local state and last event for one reference',
    'SELECT p.merchant_ref, p.state AS local_state, e.type AS last_event, e.received_at',
    'FROM payment p',
    'LEFT JOIN webhook_event e ON e.payment_id = p.id',
    'WHERE p.merchant_ref = \'ORD-1042\'',
    'ORDER BY e.received_at DESC',
    'LIMIT 1;',
  ]), checks[tag] || lines([
    'SELECT p.merchant_ref, p.state, now() - p.updated_at AS age',
    'FROM payment p',
    'WHERE p.state = \'pending\'',
    '  AND p.updated_at < now() - interval \'15 minutes\';',
  ]));
}

function paymentProd(tag, c) {
  const alerts = {
    refund: lines([
      '-- alert: refund succeeded locally but is absent at the provider',
      'SELECT r.id, r.provider_refund_id',
      'FROM refund r',
      'LEFT JOIN provider_refund pr ON pr.id = r.provider_refund_id',
      'WHERE r.state = \'succeeded\' AND pr.id IS NULL;',
    ]),
    settle: lines([
      '-- alert: settlement batch does not balance',
      'SELECT batch_id, gross_minor, fee_minor, net_minor',
      'FROM settlement_batch',
      'WHERE gross_minor - fee_minor <> net_minor;',
    ]),
    webhook: lines([
      '-- alert: webhook lag above five minutes',
      'SELECT provider, max(now() - received_at) AS lag',
      'FROM webhook_event',
      'GROUP BY provider',
      'HAVING max(now() - received_at) > interval \'5 minutes\';',
    ]),
    auth: lines([
      '-- alert: token refresh failures',
      'SELECT provider, count(*) FILTER (WHERE ok = false) AS failures',
      'FROM token_refresh_log',
      'WHERE at > now() - interval \'1 hour\'',
      'GROUP BY provider;',
    ]),
  };
  return pair(lines([
    'if (process.env.NODE_ENV === "production" &&',
    '    (process.env.PSP_ENV !== "production" || BASE.includes("sandbox"))) {',
    '  throw new Error("refusing to start: sandbox endpoint in production");',
    '}',
  ]), alerts[tag] || lines([
    '-- alert when the success ratio drops below 0.92 for ten minutes',
    'SELECT provider,',
    '       SUM(success)::numeric / NULLIF(COUNT(*), 0) AS success_ratio',
    'FROM payment_health',
    'WHERE window_start > now() - interval \'10 minutes\'',
    'GROUP BY provider',
    'HAVING SUM(success)::numeric / NULLIF(COUNT(*), 0) < 0.92;',
  ]));
}

function paymentLens(tag, c, lens) {
  if (lens === 0) return paymentContract(tag, c);
  if (lens === 1) return core(tag, c);
  if (lens === 2) return paymentLoad(tag, c);
  if (lens === 3) return paymentDiag(tag, c);
  return paymentProd(tag, c);
}

// --- WooCommerce ----------------------------------------------------------
function wooCore(tag, c) {
  switch (tag) {
    case 'market':
      return pair(lines([
        '# what the store already runs',
        'wp plugin list --status=active --fields=name,version',
        'wp wc product list --user=admin --fields=id,name,type --per_page=5',
      ]), lines([
        'SELECT option_name, option_value',
        'FROM wp_options',
        "WHERE option_name IN ('woocommerce_store_address', 'woocommerce_currency');",
      ]));
    case 'catalog':
      return pair(lines([
        '$product = new WC_Product_Variable();',
        "$product->set_name('T-Shirt');",
        '',
        '$size = new WC_Product_Attribute();',
        '$size->set_id(0);',
        "$size->set_name('Size');",
        "$size->set_options(['S', 'M', 'L']);",
        '$size->set_position(0);',
        '$size->set_visible(true);',
        '$size->set_variation(true);',
        '',
        '$product->set_attributes([$size]);',
        '$product->save();',
      ]), lines([
        'SELECT post_parent, COUNT(*) AS variations',
        'FROM wp_posts',
        "WHERE post_type = 'product_variation'",
        'GROUP BY post_parent',
        'HAVING COUNT(*) > 100;',
      ]));
    case 'cart':
      return pair(lines([
        "add_action('woocommerce_before_calculate_totals', function ($cart) {",
        '  foreach ($cart->get_cart() as $item) {',
        "    if ($item['quantity'] >= 3) {",
        "      $item['data']->set_price($item['data']->get_regular_price() * 0.9);",
        '    }',
        '  }',
        '}, 20);',
      ]), lines([
        'SELECT session_key, session_expiry',
        'FROM wp_woocommerce_sessions',
        'WHERE session_expiry < UNIX_TIMESTAMP();',
      ]));
    case 'checkout':
      return pair(lines([
        "add_action('woocommerce_checkout_process', function () {",
        "  if (empty($_POST['billing_phone'])) {",
        "    wc_add_notice(__('Phone is required for delivery.', 'shop'), 'error');",
        '  }',
        '});',
      ]), lines([
        'SELECT status, COUNT(*) FROM wp_wc_orders',
        'WHERE date_created > NOW() - INTERVAL 1 DAY',
        'GROUP BY status;',
      ]));
    case 'orders':
      return pair(lines([
        '$order = wc_get_order($order_id);',
        "$order->set_status('processing');",
        "$order->add_order_note('Payment confirmed by webhook.');",
        '$order->save();',
      ]), lines([
        'SELECT id, status, total_amount',
        'FROM wp_wc_orders',
        "WHERE status = 'pending' AND date_created < NOW() - INTERVAL 1 HOUR;",
      ]));
    case 'hpos':
      return pair(lines([
        "add_action('before_woocommerce_init', function () {",
        "  \\Automattic\\WooCommerce\\Utilities\\FeaturesUtil::declare_compatibility('custom_order_tables', __FILE__, true);",
        '});',
      ]), lines([
        'SELECT COUNT(*) FROM wp_wc_orders;',
        "SELECT COUNT(*) FROM wp_posts WHERE post_type = 'shop_order';",
      ]));
    case 'tax':
      return pair(lines([
        "$rates = WC_Tax::get_rates_for_tax_class('reduced-rate');",
        '$taxes = WC_Tax::calc_tax(100, $rates, false);',
      ]), lines([
        'SELECT order_id, tax_total, shipping_tax_total',
        'FROM wp_wc_order_tax_lookup',
        'WHERE tax_total < 0;',
      ]));
    case 'shipping':
      return pair(lines([
        "add_filter('woocommerce_package_rates', function ($rates, $package) {",
        "  if ($package['destination']['country'] === 'BD') {",
        "    unset($rates['flat_rate:2']);",
        '  }',
        '  return $rates;',
        '}, 10, 2);',
      ]), lines([
        'SELECT zone_id, method_id, instance_id',
        'FROM wp_woocommerce_shipping_zone_methods',
        'WHERE is_enabled = 0;',
      ]));
    case 'coupon':
      return pair(lines([
        "$coupon = new WC_Coupon('SAVE10');",
        '$coupon->set_amount(10);',
        '$coupon->set_usage_limit(100);',
        "$coupon->set_date_expires('2026-12-31');",
        '$coupon->save();',
      ]), lines([
        'SELECT coupon_id, COUNT(*) FROM wp_wc_order_coupon_lookup',
        'GROUP BY coupon_id HAVING COUNT(*) > 1000;',
      ]));
    case 'inventory':
      return pair(lines([
        '$order = wc_get_order($order_id);',
        'if (wc_reserve_stock_for_order($order)) {',
        "  $order->add_order_note('Stock reserved for 15 minutes.');",
        '}',
      ]), lines([
        'SELECT product_id, stock_quantity',
        'FROM wp_wc_product_meta_lookup',
        'WHERE stock_quantity < 0;',
      ]));
    case 'gateway':
      return pair(lines([
        'class WC_Gateway_Example extends WC_Payment_Gateway {',
        '  public function __construct() {',
        "    $this->id = 'example';",
        "    $this->supports = ['products', 'refunds'];",
        '  }',
        '  public function process_payment($order_id) {',
        '    $order = wc_get_order($order_id);',
        "    return ['result' => 'success', 'redirect' => $this->get_return_url($order)];",
        '  }',
        '}',
      ]), lines([
        'SELECT option_name FROM wp_options',
        "WHERE option_name LIKE 'woocommerce_example_%'",
        "  AND option_value LIKE '%secret%';",
      ]));
    case 'blocks':
      return pair(lines([
        "add_action('woocommerce_blocks_payment_method_type_registration', function ($registry) {",
        '  $registry->register(new MyGatewayBlockMethod());',
        '});',
      ]), lines([
        'curl -s https://shop.test/wp-json/wc/store/v1/cart',
        '# expect a cart token, not a payment method list',
      ]));
    case 'api':
      return pair(lines([
        "add_action('rest_api_init', function () {",
        "  register_rest_route('shop/v1', '/orders', [",
        "    'methods' => 'POST',",
        "    'callback' => 'shop_create_order',",
        "    'permission_callback' => function () {",
        "      return current_user_can('edit_shop_orders');",
        '    },',
        '  ]);',
        '});',
      ]), lines([
        'curl -i -X POST https://shop.test/wp-json/shop/v1/orders',
        '# expect 401 without credentials, 403 with a customer account',
      ]));
    case 'cron':
      return pair(lines([
        "as_schedule_single_action(time() + 60, 'shop_reconcile_payments', ['date' => '2026-12-01']);",
      ]), lines([
        'SELECT status, COUNT(*) FROM wp_actionscheduler_actions',
        'GROUP BY status;',
      ]));
    case 'template':
      return pair(lines([
        '// child theme override, versioned against WooCommerce 9.x',
        '// woocommerce/single-product/price.php',
      ]), lines([
        "find . -path '*/woocommerce/*' -name '*.php' | wc -l",
      ]));
    case 'themejson':
      return pair(lines([
        '{',
        '  "version": 2,',
        '  "settings": {',
        '    "color": { "palette": [{ "slug": "brand", "color": "var(--brand)" }] },',
        '    "layout": { "contentSize": "720px" }',
        '  }',
        '}',
      ]), lines([
        "grep -rn '#[0-9a-fA-F]\\{6\\}' templates/",
      ]));
    case 'pluginarch':
      return pair(lines([
        "add_action('before_woocommerce_init', function () {",
        "  if (class_exists('\\\\Automattic\\\\WooCommerce\\\\Utilities\\\\FeaturesUtil')) {",
        "    \\Automattic\\WooCommerce\\Utilities\\FeaturesUtil::declare_compatibility('custom_order_tables', __FILE__, true);",
        '  }',
        '});',
      ]), lines([
        "grep -rn 'function wc_' includes/ | head",
        '# namespace every symbol with the plugin prefix',
      ]));
    case 'security':
      return pair(lines([
        "if (!current_user_can('manage_woocommerce')) {",
        "  wp_die('Forbidden', 403);",
        '}',
        "check_admin_referer('shop_settings_save');",
      ]), lines([
        "grep -rn \"permission_callback' => '__return_true'\" includes/",
      ]));
    case 'testing':
      return pair(lines([
        'class Shop_Gateway_Test extends WP_UnitTestCase {',
        '  public function test_decline_does_not_retry() {',
        "    $result = shop_charge(['code' => 'insufficient_funds']);",
        "    $this->assertFalse($result['retry']);",
        "    $this->assertSame('failed', $result['state']);",
        '  }',
        '}',
      ]), lines([
        'wp test scaffold',
        'wp test run --testsuite=shop',
      ]));
    case 'golive':
      return pair(lines([
        'wp wc payment_gateway list --user=admin --fields=id,enabled',
        'wp option get woocommerce_currency',
        'curl -fsS https://shop.test/wp-json/wc/store/v1/cart',
      ]), lines([
        'SELECT option_name, option_value FROM wp_options',
        "WHERE option_name IN ('woocommerce_currency', 'woocommerce_default_country', 'woocommerce_calc_taxes');",
      ]));
    case 'ops':
      return pair(lines([
        'wp cron event list',
        'wp action-scheduler list --status=failed',
      ]), lines([
        'SELECT status, COUNT(*) FROM wp_actionscheduler_actions',
        'GROUP BY status;',
      ]));
    case 'currency':
      return pair(lines([
        "echo wc_price(1500, ['currency' => 'USD']);",
        '// do not format money by hand: wc_price() applies the store settings',
      ]), lines([
        'SELECT DISTINCT currency FROM wp_wc_orders',
        'WHERE date_created > NOW() - INTERVAL 30 DAY;',
      ]));
    case 'refund':
      return pair(lines([
        '$order = wc_get_order($order_id);',
        '$refund = wc_create_refund([',
        "  'order_id' => $order_id,",
        "  'amount' => 75.00,",
        "  'reason' => 'Customer request',",
        ']);',
      ]), lines([
        'SELECT r.order_id, SUM(r.amount) AS refunded, o.total_amount',
        'FROM wp_wc_order_refunds r',
        'JOIN wp_wc_orders o ON o.id = r.order_id',
        'GROUP BY r.order_id, o.total_amount',
        'HAVING SUM(r.amount) > o.total_amount;',
      ]));
    case 'webhook':
      return pair(lines([
        "$body = wp_json_encode(['order_id' => $order_id, 'state' => 'paid']);",
        "$signature = hash_hmac('sha256', $body, $secret);",
        "wp_remote_post('https://erp.test/hooks/orders', [",
        "  'headers' => ['X-Signature' => $signature],",
        "  'body' => $body,",
        ']);',
      ]), lines([
        'if (!hash_equals($expected, $received)) {',
        '  status_header(401);',
        '  exit;',
        '}',
      ]));
    case 'reconcile':
      return pair(lines([
        'SELECT o.id AS order_id, o.total_amount, p.amount AS payout_amount',
        'FROM wp_wc_orders o',
        'LEFT JOIN payout_line p ON p.order_id = o.id',
        'WHERE p.order_id IS NULL OR p.amount <> o.total_amount;',
      ]), lines([
        'SELECT COUNT(*) AS unmatched',
        'FROM wp_wc_orders o',
        'LEFT JOIN payout_line p ON p.order_id = o.id',
        "WHERE o.status = 'completed' AND p.order_id IS NULL;",
      ]));
    case 'settle':
      return pair(lines([
        'SELECT DATE(o.date_completed) AS day,',
        '       SUM(o.total_amount) AS gross,',
        '       SUM(p.fee) AS fees,',
        '       SUM(p.net) AS net',
        'FROM wp_wc_orders o',
        'JOIN payout_line p ON p.order_id = o.id',
        'WHERE o.date_completed > NOW() - INTERVAL 30 DAY',
        'GROUP BY DATE(o.date_completed);',
      ]), lines([
        'SELECT batch_id, gross, fee, net FROM payout_batch',
        'WHERE gross - fee <> net;',
      ]));
    case 'support':
      return pair(lines([
        '$order = wc_get_order($order_id);',
        'foreach ($order->get_order_notes() as $note) {',
        "  echo esc_html($note->date_created->date('c') . ' ' . $note->content);",
        '}',
      ]), lines([
        'SELECT actor, action, at FROM shop_audit_log',
        'WHERE order_id = %d ORDER BY at DESC;',
      ]));
    case 'docs':
      return pair(lines([
        'woocommerce: 9.x',
        'wordpress: 6.8',
        'php: 8.2',
        'docs_read: 2026-12-01',
      ]), lines([
        'grep -rn "deprecated" CHANGELOG.md | head -20',
      ]));
    default:
      return pair(lines([
        '// WooCommerce 9.x',
        "add_action('plugins_loaded', function () {",
        "  if (!class_exists('WooCommerce')) {",
        '    return;',
        '  }',
        '});',
      ]), 'SELECT 1;');
  }
}

const WOO_CONTRACT = {
  market: '// platform floor: WordPress 6.8+, PHP 8.2+, WooCommerce 9.x',
  catalog: '// WC_Product::set_attributes() takes WC_Product_Attribute objects',
  cart: '// WC()->cart->get_cart() returns line items keyed by cart item key',
  checkout: '// woocommerce_checkout_process fires before the order exists',
  orders: '// wc_get_order() returns WC_Order; setters, then save()',
  hpos: '// HPOS: orders live in wc_orders, not wp_posts',
  tax: '// WC_Tax::calc_tax($price, $rates, $price_includes_tax)',
  shipping: '// woocommerce_package_rates filters WC_Shipping_Rate objects',
  coupon: '// WC_Coupon::set_amount() is the discount, not the cart total',
  inventory: '// wc_reserve_stock_for_order() holds stock for a pending order',
  gateway: '// process_payment() returns [result, redirect]',
  blocks: '// block methods extend AbstractPaymentMethodType',
  api: '// register_rest_route() requires permission_callback',
  cron: '// as_schedule_single_action($timestamp, $hook, $args)',
  template: '// child theme overrides win before the plugin template',
  themejson: '// theme.json settings become CSS custom properties',
  pluginarch: '// plugins_loaded fires after every active plugin loads',
  security: '// check_admin_referer() before writes; current_user_can() before reads',
  testing: '// WP_UnitTestCase rolls the database back per test',
  golive: '// production: WP_DEBUG false, real cron, HTTPS everywhere',
  ops: '// Action Scheduler tables: actionscheduler_actions and _logs',
  currency: '// wc_price() applies the store currency; do not format by hand',
  refund: '// wc_create_refund() writes the refund and the order note',
  webhook: '// wp_remote_post() with an HMAC signature header',
  reconcile: '// match on transaction id, not on amount',
  settle: '// payouts are separate from order totals',
  support: '// order notes are the audit trail',
  docs: '// WooCommerce 9.x, WordPress 6.8, PHP 8.2',
};

const WOO_DIAG = {
  market: ['wp_options', "option_name = 'woocommerce_currency' AND option_value = ''"],
  catalog: ['wp_posts', "post_type = 'product_variation' AND post_parent = 0"],
  cart: ['wp_woocommerce_sessions', 'session_expiry < UNIX_TIMESTAMP()'],
  checkout: ['wp_wc_orders', "status = 'checkout-draft' AND date_created < NOW() - INTERVAL 1 DAY"],
  orders: ['wp_wc_orders', "status = 'pending' AND date_created < NOW() - INTERVAL 1 HOUR"],
  hpos: ['wp_posts', "post_type = 'shop_order'"],
  tax: ['wp_wc_order_tax_lookup', 'tax_total < 0'],
  shipping: ['wp_woocommerce_shipping_zone_methods', 'is_enabled = 0'],
  coupon: ['wp_wc_order_coupon_lookup', 'coupon_id = 0'],
  inventory: ['wp_wc_product_meta_lookup', 'stock_quantity < 0'],
  gateway: ['wp_options', "option_name LIKE 'woocommerce_%_settings' AND option_value LIKE '%secret%'"],
  blocks: ['wp_options', "option_name = 'woocommerce_feature_block_checkout_enabled' AND option_value = 'no'"],
  api: ['wp_options', "option_name = 'permalink_structure' AND option_value = ''"],
  cron: ['wp_actionscheduler_actions', "status = 'failed'"],
  template: ['wp_options', "option_name = 'template' AND option_value = ''"],
  themejson: ['wp_options', "option_name LIKE 'theme_mods_%'"],
  pluginarch: ['wp_options', "option_name LIKE 'shop_%' AND option_value = ''"],
  security: ['wp_options', "option_name = 'users_can_register' AND option_value = '1'"],
  testing: ['wp_options', "option_name = 'woocommerce_test_mode'"],
  golive: ['wp_options', "option_name = 'woocommerce_currency' AND option_value = ''"],
  ops: ['wp_actionscheduler_actions', "status = 'failed'"],
  currency: ['wp_wc_orders', "currency = ''"],
  refund: ['wp_wc_orders', "type = 'shop_order_refund' AND total_amount <= 0"],
  webhook: ['wp_options', "option_name LIKE 'webhook_%' AND option_value = ''"],
  reconcile: ['wp_wc_orders', "status = 'completed' AND date_paid IS NULL"],
  settle: ['wp_wc_orders', "status = 'completed' AND date_completed IS NULL"],
  support: ['wp_wc_orders', "status = 'pending' AND date_created < NOW() - INTERVAL 1 DAY"],
  docs: ['wp_options', "option_name = 'woocommerce_db_version' AND option_value = ''"],
};

function wooLens(tag, c, lens) {
  if (lens === 1) return wooCore(tag, c);
  if (lens === 0) {
    const contract = WOO_CONTRACT[tag] || WOO_CONTRACT.market;
    return pair(lines([
      contract,
      "if (!current_user_can('manage_woocommerce')) {",
      "  throw new RuntimeException('capability check failed');",
      '}',
    ]), lines([
      '// a contract mismatch is a defect in the caller, not a runtime condition',
      "if (!is_array($input)) {",
      "  throw new InvalidArgumentException('expected an array');",
      '}',
    ]));
  }
  if (lens === 2) {
    return pair(lines([
      "for ($page = 1; $page <= 10; $page++) {",
      "  as_enqueue_async_action('shop_batch_" + (c.key || 'job') + "', ['page' => $page], 'shop');",
      '}',
    ]), lines([
      'SELECT hook, COUNT(*) AS queued, min(scheduled_at) AS next_run',
      'FROM wp_actionscheduler_actions',
      "WHERE status = 'pending' AND hook LIKE 'shop_%'",
      'GROUP BY hook',
      'ORDER BY queued DESC;',
    ]));
  }
  if (lens === 3) {
    const d = WOO_DIAG[tag] || WOO_DIAG.market;
    return pair(lines([
      '-- diagnose ' + tag + ': rows that disagree with the expected state',
      'SELECT id FROM ' + d[0],
      'WHERE ' + d[1],
      'LIMIT 20;',
    ]), lines([
      '// fail the gate when a mismatch is present',
      'if ($mismatches > 0) {',
      "  throw new RuntimeException('state mismatch: " + tag + "');",
      '}',
    ]));
  }
  return pair(lines([
    'wp option get woocommerce_currency',
    'wp option get woocommerce_custom_orders_table_enabled',
    'wp action-scheduler list --status=failed',
  ]), lines([
    'if [ "$(wp action-scheduler list --status=failed --format=count)" -gt 0 ]; then',
    '  echo "failed jobs present"',
    '  exit 1',
    'fi',
  ]));
}

// --- Offline payments -----------------------------------------------------
// Bank transfer, BEFTN, RTGS, NPSB, cheque and cash on delivery have no
// request/response API. The samples therefore use the records that actually
// decide the state: the order reference, the bank statement line, the cash
// count and the courier manifest.
function offlineCore(tag, c) {
  switch (tag) {
    case 'market':
      return pair(lines([
        '-- offline channels are measured per order, not per API call',
        'SELECT channel,',
        '       COUNT(*) FILTER (WHERE paid_at IS NOT NULL) AS paid,',
        '       COUNT(*) AS orders',
        'FROM sales_order',
        "WHERE channel IN ('bank_transfer', 'cod', 'cheque')",
        "  AND created_at > now() - interval '30 days'",
        'GROUP BY channel;',
      ]), lines([
        'SELECT channel, cancel_reason, COUNT(*) AS abandoned',
        'FROM order_cancel',
        "WHERE cancel_reason IN ('slip_not_found', 'amount_mismatch', 'courier_return')",
        'GROUP BY channel, cancel_reason',
        'ORDER BY abandoned DESC;',
      ]));
    case 'onboard':
      return pair(lines([
        'merchant_bank_account:',
        '  legal_name: Example Commerce Ltd',
        '  bank_name: Example Bank PLC',
        '  routing_number: 090261726',
        '  account_number: 0123456789012',
        '  mandate_ref: BEFTN-2026-0041',
        '  statement_format: CSV',
      ]), lines([
        'SELECT step, status, updated_at',
        'FROM onboarding_step',
        "WHERE provider = 'bank_transfer'",
        "  AND status <> 'complete'",
        'ORDER BY updated_at ASC;',
      ]));
    case 'env':
      return pair(lines([
        'OFFLINE_STORE=shop.test',
        'STATEMENT_DIR=build/fixtures/statements',
        '# dated fixture: statement-2026-12-01.csv',
        '# test references start with TEST-',
      ]), lines([
        "if (process.env.NODE_ENV === 'production' && ref.startsWith('TEST-')) {",
        "  throw new Error('refusing to post a sandbox reference to production');",
        '}',
      ]));
    case 'auth':
      return pair(lines([
        '-- no token: the bank statement line is the credential',
        'SELECT s.txn_ref, o.reference',
        'FROM bank_statement s',
        'JOIN sales_order o ON o.reference = s.narration',
        'WHERE s.amount_minor = o.total_minor',
        '  AND s.value_date = o.paid_at::date;',
      ]), lines([
        'if (!slip.file_hash || !statementLineExists(slip.txnRef)) {',
        '  throw new Error("proof of payment is not a payment");',
        '}',
      ]));
    case 'create':
      return pair(lines([
        'INSERT INTO sales_order (reference, channel, total_minor, state)',
        "VALUES ('ORD-1042', 'bank_transfer', 150000, 'awaiting_payment')",
        'ON CONFLICT (reference) DO NOTHING',
        'RETURNING reference, state;',
      ]), lines([
        'SELECT reference, COUNT(*) AS orders',
        'FROM sales_order',
        "WHERE reference = 'ORD-1042'",
        'GROUP BY reference',
        'HAVING COUNT(*) > 1;',
      ]));
    case 'authorize':
      return pair(lines([
        'UPDATE sales_order',
        "SET state = 'approved', approved_by = $2, approved_at = now()",
        "WHERE reference = $1 AND state = 'awaiting_payment'",
        'RETURNING reference, state;',
      ]), lines([
        'SELECT reference, created_by, approved_by',
        'FROM sales_order',
        'WHERE created_by = approved_by;',
      ]));
    case 'hosted':
      return pair(lines([
        '<!-- payment slip -->',
        '<p>Bank: Example Bank PLC</p>',
        '<p>Account: 0123456789012</p>',
        '<p>Reference: ORD-1042</p>',
        '<p>Amount: BDT 1,500.00</p>',
      ]), lines([
        'SELECT reference',
        'FROM sales_order',
        "WHERE state = 'awaiting_payment'",
        '  AND created_at < now() - interval \'7 days\';',
      ]));
    case 'direct':
      return pair(lines([
        'function referenceFor(order) {',
        "  return 'ORD-' + String(order.id).padStart(6, '0');",
        '}',
        '// one reference per order, printed on the slip and used as the narration',
      ]), lines([
        'SELECT reference, COUNT(DISTINCT order_id) AS orders',
        'FROM bank_statement',
        'GROUP BY reference',
        'HAVING COUNT(DISTINCT order_id) > 1;',
      ]));
    case 'client':
      return pair(lines([
        'const MAX_BYTES = 5 * 1024 * 1024;',
        "if (file.size > MAX_BYTES || !['image/jpeg', 'application/pdf'].includes(file.type)) {",
        "  throw new Error('upload a JPEG or PDF under 5 MB');",
        '}',
        "if (!/^[A-Za-z0-9._-]+$/.test(file.name)) {",
        "  throw new Error('unsafe file name');",
        '}',
      ]), lines([
        'SELECT order_id, count(*) AS uploads',
        'FROM payment_proof',
        'GROUP BY order_id',
        'HAVING count(*) > 5;',
      ]));
    case 'return':
      return pair(lines([
        '// the thanks page is not a receipt',
        'const order = await orders.findByReference(req.query.ref);',
        'if (!order) return res.status(404).end();',
        "render('payment-pending', { reference: order.reference, state: order.state });",
      ]), lines([
        'SELECT reference, state',
        'FROM sales_order',
        "WHERE state = 'awaiting_payment'",
        "  AND reference LIKE 'ORD-%';",
      ]));
    case 'webhook':
      return pair(lines([
        '// bank SMS or email: keep the raw message and the parsed fields',
        'INSERT INTO bank_notice (source, raw_text, amount_minor, reference, received_at)',
        'VALUES ($1, $2, $3, $4, now())',
        'ON CONFLICT (source, raw_text) DO NOTHING;',
      ]), lines([
        'SELECT id, source, raw_text',
        'FROM bank_notice',
        'WHERE reference IS NULL',
        'ORDER BY received_at DESC;',
      ]));
    case 'status':
      return pair(lines([
        'SELECT o.reference, o.state, s.txn_ref, s.value_date',
        'FROM sales_order o',
        'LEFT JOIN bank_statement s ON s.narration = o.reference',
        "WHERE o.state = 'awaiting_payment'",
        'ORDER BY o.created_at ASC;',
      ]), lines([
        'SELECT reference, state',
        'FROM sales_order',
        "WHERE state = 'paid' AND paid_at IS NULL;",
      ]));
    case 'reconcile':
      return pair(lines([
        'SELECT o.reference, o.total_minor, s.amount_minor, s.txn_ref',
        'FROM sales_order o',
        'FULL OUTER JOIN bank_statement s ON s.narration = o.reference',
        'WHERE o.reference IS NULL OR s.txn_ref IS NULL',
        '   OR o.total_minor <> s.amount_minor;',
      ]), lines([
        'SELECT narration, COUNT(*) AS lines, SUM(amount_minor) AS total',
        'FROM bank_statement',
        'GROUP BY narration',
        'HAVING COUNT(*) > 1;',
      ]));
    case 'refund':
      return pair(lines([
        'INSERT INTO manual_refund (order_id, bank_account, amount_minor, reason, state)',
        "VALUES ($1, $2, 75000, 'customer_request', 'approved')",
        'RETURNING id, state;',
      ]), lines([
        'SELECT r.order_id, SUM(r.amount_minor) AS refunded, o.total_minor',
        'FROM manual_refund r',
        'JOIN sales_order o ON o.id = r.order_id',
        "WHERE r.state IN ('approved', 'sent')",
        'GROUP BY r.order_id, o.total_minor',
        'HAVING SUM(r.amount_minor) > o.total_minor;',
      ]));
    case 'settle':
      return pair(lines([
        'INSERT INTO cash_remittance (courier_id, business_date, expected_minor, counted_minor)',
        "VALUES ('CR-14', '2026-12-01', 450000, 449500)",
        'ON CONFLICT (courier_id, business_date) DO UPDATE',
        'SET counted_minor = EXCLUDED.counted_minor;',
      ]), lines([
        'SELECT courier_id, business_date, expected_minor - counted_minor AS variance',
        'FROM cash_remittance',
        'WHERE expected_minor <> counted_minor;',
      ]));
    case 'idem':
      return pair(lines([
        'INSERT INTO payment_confirmation (order_id, source, source_ref)',
        'VALUES ($1, $2, $3)',
        'ON CONFLICT (source, source_ref) DO NOTHING',
        'RETURNING order_id;',
      ]), lines([
        'SELECT source, source_ref, COUNT(*) AS confirmations',
        'FROM payment_confirmation',
        'GROUP BY source, source_ref',
        'HAVING COUNT(*) > 1;',
      ]));
    case 'errors':
      return pair(lines([
        'const OFFLINE_ERRORS = {',
        "  wrong_reference: 'Use the reference printed on the order.',",
        "  amount_mismatch: 'The amount does not match the order total.',",
        "  wrong_account: 'The transfer went to an account we do not use.',",
        '};',
      ]), lines([
        'SELECT reason, COUNT(*) AS cases',
        'FROM reconciliation_exception',
        'GROUP BY reason',
        'ORDER BY cases DESC;',
      ]));
    case 'recurring':
      return pair(lines([
        'INSERT INTO standing_instruction (customer_id, account_ref, amount_minor, next_run)',
        "VALUES ($1, $2, 29900, '2027-01-01')",
        'ON CONFLICT (customer_id, account_ref) DO NOTHING;',
      ]), lines([
        'SELECT customer_id, account_ref, next_run',
        'FROM standing_instruction',
        'WHERE next_run < now()',
        'ORDER BY next_run ASC;',
      ]));
    case 'payout':
      return pair(lines([
        'SELECT beneficiary_id, SUM(amount_minor) AS due',
        'FROM delivery_earning',
        "WHERE state = 'earned'",
        'GROUP BY beneficiary_id;',
      ]), lines([
        'SELECT beneficiary_id, reference, COUNT(*) AS payments',
        'FROM manual_payout',
        'GROUP BY beneficiary_id, reference',
        'HAVING COUNT(*) > 1;',
      ]));
    case 'security':
      return pair(lines([
        '-- one forged slip usually appears more than once',
        'SELECT file_hash, COUNT(*) AS uploads',
        'FROM payment_proof',
        'GROUP BY file_hash',
        'HAVING COUNT(*) > 1;',
      ]), lines([
        'SELECT actor, action, at',
        'FROM audit_log',
        "WHERE action IN ('approve_order', 'mark_paid', 'send_refund')",
        'ORDER BY at DESC;',
      ]));
    default:
      return pair(lines([
        '-- offline payment state is evidence-driven',
        'SELECT reference, state, paid_at',
        'FROM sales_order',
        'ORDER BY created_at DESC',
        'LIMIT 10;',
      ]), 'SELECT 1;');
  }
}

function offlineContract(tag, c) {
  return pair(lines([
    '// offline ' + tag + ': only evidence can change the state',
    'type OfflineStep = {',
    '  reference: string;',
    '  amountMinor: number;',
    '  evidence: "bank_statement" | "cash_count" | "courier_manifest";',
    '};',
  ]), lines([
    'const EVIDENCE = ["bank_statement", "cash_count", "courier_manifest"];',
    'if (!EVIDENCE.includes(input.evidence)) {',
    '  throw new Error("offline ' + tag + ' needs a statement line or cash count");',
    '}',
  ]));
}

function offlineLoad(tag, c) {
  return pair(lines([
    '-- ' + tag + ' is drained as a batch, not from the request thread',
    'SELECT id',
    'FROM offline_task',
    "WHERE kind = '" + tag + "' AND state = 'queued'",
    'ORDER BY created_at',
    'FOR UPDATE SKIP LOCKED',
    'LIMIT 100;',
  ]), lines([
    'SELECT kind, COUNT(*) AS backlog, max(now() - created_at) AS oldest',
    'FROM offline_task',
    "WHERE kind = '" + tag + "'",
    'GROUP BY kind',
    'HAVING COUNT(*) > 1000;',
  ]));
}

function offlineDiag(tag, c) {
  return pair(lines([
    '-- ' + tag + ': order, evidence and last actor for one reference',
    'SELECT o.reference, o.state, p.source, p.source_ref, a.actor, a.at',
    'FROM sales_order o',
    'LEFT JOIN payment_confirmation p ON p.order_id = o.id',
    'LEFT JOIN audit_log a ON a.order_id = o.id',
    "WHERE o.reference = 'ORD-1042'",
    'ORDER BY a.at DESC',
    'LIMIT 1;',
  ]), lines([
    'SELECT id, reason, now() - created_at AS age',
    'FROM reconciliation_exception',
    "WHERE kind = '" + tag + "' AND state = 'open'",
    'ORDER BY created_at ASC;',
  ]));
}

function offlineProd(tag, c) {
  return pair(lines([
    'if (process.env.OFFLINE_ENV === "production" && cfg.statementDir.includes("fixtures")) {',
    '  throw new Error("refusing to start: fixture statements in production");',
    '}',
  ]), lines([
    '-- alert: ' + tag + ' exceptions older than one business day',
    'SELECT kind, COUNT(*) AS open_cases, max(now() - created_at) AS oldest',
    'FROM reconciliation_exception',
    "WHERE kind = '" + tag + "' AND state = 'open'",
    'GROUP BY kind',
    "HAVING max(now() - created_at) > interval '1 day';",
  ]));
}

function conceptLens(tag, c, lens) {
  if (lens === 1) return offlineCore(tag, c);
  if (lens === 0) return offlineContract(tag, c);
  if (lens === 2) return offlineLoad(tag, c);
  if (lens === 3) return offlineDiag(tag, c);
  return offlineProd(tag, c);
}

// --- public entry point ---------------------------------------------------
// lens 0 = contract, 1 = implementation, 2 = load, 3 = diagnosis,
// 4 = production. variant chooses which half of the pair to render.
function codeFor(tag, concept, variant, p, lens) {
  const c = makeCtx(concept, p);
  c.tag = tag;
  const i = typeof lens === 'number' ? lens : 0;
  let out;
  if (p && p.kind === 'woo') out = wooLens(tag, c, i);
  else if (p && p.kind === 'concept') out = conceptLens(tag, c, i);
  else out = paymentLens(tag, c, i);
  return variant === 'failure' ? out.failure : out.setup;
}

module.exports = { codeFor };
