import unittest
from unittest.mock import Mock
import smtplib
from smtp import send
class TransportTest(unittest.TestCase):
    def setUp(self):
        self.env={"SMTP_USER":"sender@example.test","SMTP_PASSWORD":"test","EMAIL_FROM":"Eclat <sender@example.test>","STORE_SUPPORT_EMAIL":"support@example.test"}
        self.payload={"to":"buyer@example.test","jobId":"abc123","subject":"Test","text":"Order","html":"<p>Order</p>"}
        self.server=Mock()
        self.server.mail.return_value=(250,b"ok")
        self.server.rcpt.return_value=(250,b"ok")
        self.server.data.return_value=(250,b"ok")
        self.connect=Mock(return_value=self.server)
    def test_accept(self):
        self.assertEqual(send(self.payload,self.env,self.connect),"<eclat.abc123@example.test>")
        self.server.login.assert_called_once_with("sender@example.test","test")
        self.assertIn(b"multipart/alternative",self.server.data.call_args.args[0])
    def test_temp_reject(self):
        self.server.data.side_effect=smtplib.SMTPDataError(451,b"try later")
        self.assertEqual(send(self.payload,self.env,self.connect),"SMTP_RETRY")
    def test_ambiguous(self):
        self.server.data.side_effect=smtplib.SMTPServerDisconnected("lost connection")
        self.assertEqual(send(self.payload,self.env,self.connect),"SMTP_UNKNOWN")
    def test_bad_auth(self):
        self.server.login.side_effect=smtplib.SMTPAuthenticationError(535,b"bad")
        self.assertEqual(send(self.payload,self.env,self.connect),"SMTP_REJECTED")
        self.server.data.assert_not_called()
    def test_unsafe_port(self):
        self.env["SMTP_PORT"]="25"
        self.assertEqual(send(self.payload,self.env,self.connect),"SMTP_REJECTED")
        self.connect.assert_not_called()
    def test_starttls(self):
        self.env["SMTP_PORT"]="587"
        self.assertEqual(send(self.payload,self.env,self.connect,self.connect),"<eclat.abc123@example.test>")
        self.server.starttls.assert_called_once()
