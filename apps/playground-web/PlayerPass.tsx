import {
  Avatar, AvatarGroup, Box, Button, Checkbox, Chip, CircularProgress, Dialog, DialogActions, DialogContent,
  DialogContentText, DialogTitle, FilledInput, FormControl, FormControlLabel, FormGroup, FormHelperText, FormLabel,
  Input, InputAdornment, InputBase, InputLabel, MobileStepper, NativeSelect, OutlinedInput, Radio, RadioGroup,
  Slide, Slider, Stack, Step, StepButton, StepConnector, StepContent, StepIcon, StepLabel, Stepper, Switch,
  TextareaAutosize, Typography,
} from '@mui/material';
import { useEffect, useState } from 'react';

export function PlayerPass() {
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [team, setTeam] = useState('Solo');
  const [tag, setTag] = useState('');
  const [region, setRegion] = useState('Main floor');
  const [notes, setNotes] = useState('');
  const [session, setSession] = useState('Casual');
  const [minutes, setMinutes] = useState(30);
  const [newsletter, setNewsletter] = useState(false);
  const [reminders, setReminders] = useState(false);
  const [review, setReview] = useState(false);
  const [saving, setSaving] = useState(false);
  const [issuedTo, setIssuedTo] = useState('');
  const valid = Boolean(name.trim() && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email));

  useEffect(() => {
    if (!saving) return;
    const timer = window.setTimeout(() => {
      setSaving(false);
      setReview(false);
      setIssuedTo(name.trim());
    }, 650);
    return () => window.clearTimeout(timer);
  }, [name, saving]);

  return (
    <Stack spacing={2}>
      <Typography component="h3" variant="h6">Book a cabinet session</Typography>
      <Stepper nonLinear activeStep={step} orientation="vertical" connector={<StepConnector />}>
        <Step completed={valid}>
          <StepButton onClick={() => setStep(0)}>
            <StepLabel slots={{ stepIcon: StepIcon }}>Player details</StepLabel>
          </StepButton>
          <StepContent>
            <Stack spacing={2} sx={{ py: 1 }}>
              <FormControl variant="standard" required>
                <InputLabel htmlFor="pass-name">Player name</InputLabel>
                <Input id="pass-name" value={name} onChange={(event) => setName(event.target.value)} />
              </FormControl>
              <FormControl variant="outlined" required error={email.length > 0 && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)}>
                <InputLabel htmlFor="pass-email">Receipt email</InputLabel>
                <OutlinedInput id="pass-email" label="Receipt email" type="email" value={email}
                  aria-describedby="pass-email-hint" onChange={(event) => setEmail(event.target.value)} />
                <FormHelperText id="pass-email-hint">Enter an address for your pass confirmation.</FormHelperText>
              </FormControl>
              <FormControl variant="filled">
                <InputLabel htmlFor="pass-tag">Leaderboard tag</InputLabel>
                <FilledInput id="pass-tag" value={tag} onChange={(event) => setTag(event.target.value)}
                  endAdornment={<InputAdornment position="end"><span aria-hidden="true">★</span></InputAdornment>} />
              </FormControl>
            </Stack>
          </StepContent>
        </Step>
        <Step>
          <StepButton onClick={() => setStep(1)}>Cabinet and reminders</StepButton>
          <StepContent>
            <Stack spacing={2} sx={{ py: 1 }}>
              <FormControl variant="standard">
                <InputLabel htmlFor="pass-floor">Arcade floor</InputLabel>
                <NativeSelect value={region} inputProps={{ id: 'pass-floor' }}
                  onChange={(event) => setRegion(event.target.value)}>
                  <option>Main floor</option><option>Quiet room</option>
                </NativeSelect>
              </FormControl>
              <FormControl>
                <FormLabel id="pass-session">Session type</FormLabel>
                <RadioGroup row aria-labelledby="pass-session" value={session} onChange={(_, value) => setSession(value)}>
                  <FormControlLabel value="Casual" control={<Radio />} label="Casual" />
                  <FormControlLabel value="Tournament" control={<Radio />} label="Tournament" />
                </RadioGroup>
              </FormControl>
              <Box>
                <Typography id="pass-duration">Session length ({minutes} minutes)</Typography>
                <Slider value={minutes} min={15} max={60} step={15} marks aria-labelledby="pass-duration"
                  getAriaValueText={(value) => `${value} minutes`} onChange={(_, value) => setMinutes(value)} />
              </Box>
              <FormGroup>
                <FormControlLabel control={<Switch checked={reminders} onChange={(_, value) => setReminders(value)} />}
                  label="Remind me before my session" />
                <FormControlLabel control={<Checkbox checked={newsletter} onChange={(_, value) => setNewsletter(value)} />}
                  label="Send me arcade news" />
              </FormGroup>
              <InputBase value={team} onChange={(event) => setTeam(event.target.value)}
                startAdornment={<InputAdornment position="start">Team</InputAdornment>}
                inputProps={{ 'aria-label': 'Team name' }} sx={{ px: 1, border: 1, borderColor: 'divider', borderRadius: 1 }} />
              <label htmlFor="pass-notes">Access requests</label>
              <TextareaAutosize id="pass-notes" minRows={2} value={notes} onChange={(event) => setNotes(event.target.value)}
                style={{ width: '100%', font: 'inherit', color: 'inherit', background: 'transparent', padding: 8 }} />
            </Stack>
          </StepContent>
        </Step>
      </Stepper>
      <MobileStepper steps={2} position="static" activeStep={step} variant="dots"
        backButton={<Button disabled={step === 0} onClick={() => setStep(0)}>Back</Button>}
        nextButton={step === 0 ? <Button onClick={() => setStep(1)}>Next</Button> :
          <Button disabled={!valid} onClick={() => setReview(true)}>Review pass</Button>} />
      {step === 1 && !valid && <Typography color="text.secondary">Add a player name and receipt email to review the pass.</Typography>}
      {issuedTo && <Slide in direction="up">
        <Box role="status"><Chip color="success" label={`Pass issued for ${issuedTo}`} /></Box>
      </Slide>}
      <Dialog open={review} onClose={() => { if (!saving) setReview(false); }} aria-labelledby="pass-review">
        <DialogTitle id="pass-review">Review your arcade pass</DialogTitle>
        <DialogContent>
          <AvatarGroup max={3} sx={{ justifyContent: 'flex-end', mb: 1 }}>
            <Avatar alt={name}>{name.trim()[0]}</Avatar>
            <Avatar alt={team}>{team.trim()[0]}</Avatar>
          </AvatarGroup>
          <DialogContentText>
            {name}{tag.trim() && ` (${tag.trim()})`} is booking {minutes} minutes for a {session.toLowerCase()} session
            on the {region.toLowerCase()}. Receipt email is {email}.
          </DialogContentText>
          <DialogContentText>{reminders ? 'Session reminders on.' : 'Session reminders off.'} {newsletter ? 'Arcade news on.' : 'Arcade news off.'}</DialogContentText>
          {notes.trim() && <DialogContentText>Access requests entered for this session.</DialogContentText>}
        </DialogContent>
        <DialogActions>
          <Button disabled={saving} onClick={() => setReview(false)}>Edit pass</Button>
          <Button disabled={saving} onClick={() => setSaving(true)}
            startIcon={saving ? <CircularProgress size={16} aria-label="Issuing pass" /> : undefined}>
            {saving ? 'Issuing pass' : 'Issue pass'}
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
}
